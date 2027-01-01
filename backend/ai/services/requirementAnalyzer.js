import crypto from 'node:crypto';
import { AppError } from '../../utils/appError.js';
import {
  buildRequirementAnalysisUserPrompt,
  REQUIREMENT_ANALYSIS_RESPONSE_SCHEMA,
  REQUIREMENT_ANALYSIS_SYSTEM_INSTRUCTION,
} from '../prompts/requirementAnalysisPrompt.js';
import { generateStructuredAnalysis } from '../providers/geminiProvider.js';

export const MAX_REQUEST_LENGTH = 10000;

function asNonEmptyString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeWhitespace(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function isEvidenceGrounded(evidencePhrase, normalizedSource) {
  const normalizedEvidence = normalizeWhitespace(evidencePhrase);
  if (!normalizedEvidence) return false;
  return normalizedSource.includes(normalizedEvidence);
}

function normalizePriority(priority) {
  if (priority === 'High' || priority === 'Medium' || priority === 'Low') {
    return priority;
  }
  const lower = String(priority ?? '').toLowerCase();
  if (lower.startsWith('h')) return 'High';
  if (lower.startsWith('l')) return 'Low';
  return 'Medium';
}

function validateAndNormalizeAnalysis(raw, sourceRequest) {
  if (!raw || typeof raw !== 'object') {
    throw new AppError(502, 'AI analysis returned an invalid structure.', 'GEMINI_INVALID_SCHEMA');
  }

  const normalizedSource = normalizeWhitespace(sourceRequest);
  const rawOverview = raw.project_overview && typeof raw.project_overview === 'object'
    ? raw.project_overview
    : {};

  const confirmedRequirements = [];
  const unclearRequirements = [];

  asArray(raw.confirmed_requirements).forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const requirement = asNonEmptyString(item.requirement);
    if (!requirement) return;
    const evidencePhrase = asNonEmptyString(item.evidence_phrase);
    const category = asNonEmptyString(item.category, 'General');

    if (isEvidenceGrounded(evidencePhrase, normalizedSource)) {
      confirmedRequirements.push({
        id: asNonEmptyString(item.id, `conf-${index + 1}`),
        requirement,
        evidence_phrase: evidencePhrase,
        category,
        ...(asNonEmptyString(item.notes) ? { notes: asNonEmptyString(item.notes) } : {}),
      });
    } else {
      // Never present an unverified quote as a Confirmed requirement.
      unclearRequirements.push({
        id: asNonEmptyString(item.id, `unc-demoted-${index + 1}`),
        requirement,
        evidence_phrase: evidencePhrase || 'Not verbatim in client request',
        reason_unclear:
          'No exact verbatim supporting phrase was verified in the supplied client request.',
        suggested_clarification:
          'Confirm directly with the client whether this requirement is explicitly in scope.',
        category,
      });
    }
  });

  asArray(raw.unclear_requirements).forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const requirement = asNonEmptyString(item.requirement);
    if (!requirement) return;
    const evidencePhrase = asNonEmptyString(item.evidence_phrase);
    const grounded = isEvidenceGrounded(evidencePhrase, normalizedSource);

    unclearRequirements.push({
      id: asNonEmptyString(item.id, `unc-${index + 1}`),
      requirement,
      evidence_phrase: grounded ? evidencePhrase : 'Not verbatim in client request',
      reason_unclear: asNonEmptyString(
        item.reason_unclear,
        'Needs additional specificity before implementation.',
      ),
      suggested_clarification: asNonEmptyString(
        item.suggested_clarification,
        'Ask the client to define exact expectations and acceptance criteria.',
      ),
      category: asNonEmptyString(item.category, 'General'),
    });
  });

  const missingRequirements = asArray(raw.missing_requirements)
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const missingItem = asNonEmptyString(item.missing_item);
      if (!missingItem) return null;
      return {
        id: asNonEmptyString(item.id, `miss-${index + 1}`),
        missing_item: missingItem,
        why_it_matters: asNonEmptyString(
          item.why_it_matters,
          'Clarifying this prevents scope gaps and rework.',
        ),
        suggested_question: asNonEmptyString(
          item.suggested_question,
          `Please clarify your expectations regarding: ${missingItem}.`,
        ),
        category: asNonEmptyString(item.category, 'Scope'),
      };
    })
    .filter(Boolean);

  const ambiguities = asArray(raw.ambiguities)
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const originalPhrase = asNonEmptyString(item.original_phrase);
      const issue = asNonEmptyString(item.issue);
      if (!originalPhrase && !issue) return null;
      if (originalPhrase && !isEvidenceGrounded(originalPhrase, normalizedSource)) {
        return null;
      }
      return {
        id: asNonEmptyString(item.id, `amb-${index + 1}`),
        original_phrase: originalPhrase,
        issue: issue || 'Ambiguous wording requires clarification.',
        suggested_clarification: asNonEmptyString(
          item.suggested_clarification,
          'Request measurable criteria from the client.',
        ),
        impact_area: asNonEmptyString(item.impact_area, 'Scope'),
      };
    })
    .filter(Boolean);

  const clarificationQuestions = asArray(raw.clarification_questions)
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const question = asNonEmptyString(item.question);
      if (!question) return null;
      return {
        id: asNonEmptyString(item.id, `q-${index + 1}`),
        priority: normalizePriority(item.priority),
        question,
        context: asNonEmptyString(item.context, 'Clarifies open project scope.'),
        related_to: asNonEmptyString(item.related_to, 'General'),
      };
    })
    .filter(Boolean);

  const rawBrief = raw.project_brief && typeof raw.project_brief === 'object'
    ? raw.project_brief
    : {};

  const notSpecified = 'Not specified in client request — clarification required.';
  const projectBrief = {
    project_overview: asNonEmptyString(rawBrief.project_overview, notSpecified),
    project_objectives: asNonEmptyString(rawBrief.project_objectives, notSpecified),
    confirmed_scope: asNonEmptyString(rawBrief.confirmed_scope, notSpecified),
    unresolved_requirements: asNonEmptyString(rawBrief.unresolved_requirements, notSpecified),
    deliverables: asNonEmptyString(rawBrief.deliverables, notSpecified),
    constraints_and_dependencies: asNonEmptyString(
      rawBrief.constraints_and_dependencies,
      notSpecified,
    ),
    timeline: asNonEmptyString(rawBrief.timeline, notSpecified),
  };

  const deliverablesChecklist = asArray(raw.deliverables_checklist)
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const text = asNonEmptyString(item.text);
      if (!text) return null;
      const status = item.status === 'Confirmed' ? 'Confirmed' : 'To be confirmed';
      return {
        id: asNonEmptyString(item.id, `del-${index + 1}`),
        text,
        status,
        checked: false,
      };
    })
    .filter(Boolean);

  const projectType =
    typeof rawOverview.project_type === 'string' && rawOverview.project_type.trim()
      ? rawOverview.project_type.trim()
      : null;

  return {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    source_request: sourceRequest,
    is_sample_demo: false,
    demo_notice: '',
    project_overview: {
      title: asNonEmptyString(rawOverview.title, 'Untitled Project Request'),
      summary: asNonEmptyString(rawOverview.summary, 'Summary derived from the supplied client request.'),
      project_type: projectType,
      ...(asNonEmptyString(rawOverview.project_type_note)
        ? { project_type_note: asNonEmptyString(rawOverview.project_type_note) }
        : {}),
      counts: {
        confirmed: confirmedRequirements.length,
        unclear: unclearRequirements.length,
        missing: missingRequirements.length,
      },
    },
    confirmed_requirements: confirmedRequirements,
    unclear_requirements: unclearRequirements,
    missing_requirements: missingRequirements,
    ambiguities,
    clarification_questions: clarificationQuestions,
    project_brief: projectBrief,
    deliverables_checklist: deliverablesChecklist,
  };
}

export async function analyzeProjectRequest(rawRequestText) {
  if (typeof rawRequestText !== 'string') {
    throw new AppError(
      400,
      'Project request text is required.',
      'INVALID_REQUEST_TEXT',
    );
  }

  const trimmed = rawRequestText.trim();
  if (!trimmed) {
    throw new AppError(
      400,
      'Please enter a project request before running analysis.',
      'EMPTY_REQUEST_TEXT',
    );
  }

  if (trimmed.length > MAX_REQUEST_LENGTH) {
    throw new AppError(
      400,
      `Project request must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
      'REQUEST_TOO_LONG',
    );
  }

  const rawAnalysis = await generateStructuredAnalysis({
    systemInstruction: REQUIREMENT_ANALYSIS_SYSTEM_INSTRUCTION,
    userPrompt: buildRequirementAnalysisUserPrompt(trimmed),
    responseSchema: REQUIREMENT_ANALYSIS_RESPONSE_SCHEMA,
  });

  return validateAndNormalizeAnalysis(rawAnalysis, trimmed);
}
