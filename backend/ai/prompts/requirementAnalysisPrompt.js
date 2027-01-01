export const REQUIREMENT_ANALYSIS_SYSTEM_INSTRUCTION = `You are BriefReady, a senior software requirements analyst and technical project architect.
Your job is to transform a raw, vague, or incomplete client project request into a strictly evidence-based, structured project brief.

CRITICAL ANTI-HALLUCINATION RULES:
1. Analyze ONLY what is explicitly written in the client request. Never invent features, user roles, integrations, timelines, budgets, tech stacks, SLAs, compliance requirements, or deliverables that were not stated.
2. Every item in "confirmed_requirements" MUST quote a verbatim, exact substring copied character-for-character from the client request in "evidence_phrase". Only classify something as Confirmed if it is clearly and unambiguously requested.
3. Every item in "unclear_requirements" MUST quote a verbatim, exact substring copied character-for-character from the client request in "evidence_phrase" that is vague, ambiguous, subjective, or underspecified.
4. Put essential absent information (such as target users, authentication, timeline, budget, platform, integrations, hosting, success criteria, or scope boundaries) in "missing_requirements". Do NOT claim missing items are requested.
5. In "ambiguities", identify vague wording, subjective adjectives (e.g., "modern", "fast", "simple", "scalable"), or contradictions using verbatim "original_phrase" quotes from the client request.
6. In "clarification_questions", produce concise, prioritized (High, Medium, Low) questions grounded in the unclear and missing items so a delivery team can resolve scope before building.
7. In "project_overview.project_type", return null if the project type is not clearly stated; otherwise return a short label supported by the request.
8. In "project_brief", explicitly mark unstated information as "Not specified in client request — clarification required." Never fill gaps with guessed timelines or assumptions.
9. In "deliverables_checklist", mark status as "Confirmed" ONLY for deliverables explicitly stated in the request, and "To be confirmed" for any suggested deliverable awaiting client confirmation. Set "checked" to false for all items.
10. Output valid JSON strictly matching the provided schema.`;

export const REQUIREMENT_ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'project_overview',
    'confirmed_requirements',
    'unclear_requirements',
    'missing_requirements',
    'ambiguities',
    'clarification_questions',
    'project_brief',
    'deliverables_checklist',
  ],
  properties: {
    project_overview: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'summary', 'project_type', 'project_type_note', 'counts'],
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        project_type: { type: ['string', 'null'] },
        project_type_note: { type: 'string' },
        counts: {
          type: 'object',
          additionalProperties: false,
          required: ['confirmed', 'unclear', 'missing'],
          properties: {
            confirmed: { type: 'integer' },
            unclear: { type: 'integer' },
            missing: { type: 'integer' },
          },
        },
      },
    },
    confirmed_requirements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'requirement', 'evidence_phrase', 'category', 'notes'],
        properties: {
          id: { type: 'string' },
          requirement: { type: 'string' },
          evidence_phrase: { type: 'string' },
          category: { type: 'string' },
          notes: { type: 'string' },
        },
      },
    },
    unclear_requirements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'requirement',
          'evidence_phrase',
          'reason_unclear',
          'suggested_clarification',
          'category',
        ],
        properties: {
          id: { type: 'string' },
          requirement: { type: 'string' },
          evidence_phrase: { type: 'string' },
          reason_unclear: { type: 'string' },
          suggested_clarification: { type: 'string' },
          category: { type: 'string' },
        },
      },
    },
    missing_requirements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'missing_item', 'why_it_matters', 'suggested_question', 'category'],
        properties: {
          id: { type: 'string' },
          missing_item: { type: 'string' },
          why_it_matters: { type: 'string' },
          suggested_question: { type: 'string' },
          category: { type: 'string' },
        },
      },
    },
    ambiguities: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'original_phrase', 'issue', 'suggested_clarification', 'impact_area'],
        properties: {
          id: { type: 'string' },
          original_phrase: { type: 'string' },
          issue: { type: 'string' },
          suggested_clarification: { type: 'string' },
          impact_area: { type: 'string' },
        },
      },
    },
    clarification_questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'priority', 'question', 'context', 'related_to'],
        properties: {
          id: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          question: { type: 'string' },
          context: { type: 'string' },
          related_to: { type: 'string' },
        },
      },
    },
    project_brief: {
      type: 'object',
      additionalProperties: false,
      required: [
        'project_overview',
        'project_objectives',
        'confirmed_scope',
        'unresolved_requirements',
        'deliverables',
        'constraints_and_dependencies',
        'timeline',
      ],
      properties: {
        project_overview: { type: 'string' },
        project_objectives: { type: 'string' },
        confirmed_scope: { type: 'string' },
        unresolved_requirements: { type: 'string' },
        deliverables: { type: 'string' },
        constraints_and_dependencies: { type: 'string' },
        timeline: { type: 'string' },
      },
    },
    deliverables_checklist: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'text', 'status', 'checked'],
        properties: {
          id: { type: 'string' },
          text: { type: 'string' },
          status: { type: 'string', enum: ['Confirmed', 'To be confirmed'] },
          checked: { type: 'boolean' },
        },
      },
    },
  },
};

export function buildRequirementAnalysisUserPrompt(sourceRequest) {
  return [
    'Analyze the following client project request strictly according to your rules.',
    'Do not assume or fabricate unstated requirements.',
    'Every evidence_phrase and original_phrase must appear verbatim in the client request below.',
    '',
    '--- CLIENT PROJECT REQUEST START ---',
    sourceRequest,
    '--- CLIENT PROJECT REQUEST END ---',
  ].join('\n');
}
