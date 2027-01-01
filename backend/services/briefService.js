import crypto from 'node:crypto';
import { getDb } from '../database.js';
import { AppError } from '../utils/appError.js';

const ALLOWED_STATUSES = new Set(['Draft', 'In Review', 'Confirmed', 'Finalised', 'Archived']);
const ALLOWED_REQ_STATUSES = new Set([
  'confirmed_original',
  'confirmed_client',
  'pending',
  'excluded',
]);
const ALLOWED_APPROVAL_STATUSES = new Set([
  'Pending approval',
  'Approved',
  'Approved with conditions',
]);

function safeJsonParse(raw, fallback) {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function mapVersionRow(row) {
  return {
    id: row.id,
    brief_id: row.brief_id,
    version_number: row.version_number,
    label: row.label,
    brief_snapshot: safeJsonParse(row.brief_snapshot_json, {}),
    checklist_snapshot: safeJsonParse(row.checklist_snapshot_json, []),
    responses_snapshot: safeJsonParse(row.responses_snapshot_json, []),
    finalised_snapshot: row.finalised_snapshot_json
      ? safeJsonParse(row.finalised_snapshot_json, null)
      : null,
    is_finalised: Boolean(row.is_finalised),
    created_at: row.created_at,
  };
}

function mapBriefRow(row, versions = undefined) {
  return {
    id: row.id,
    owner_id: row.owner_id,
    title: row.title,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at ?? null,
    is_deleted: Boolean(row.is_deleted),
    result: safeJsonParse(row.original_analysis_json, {}),
    edited_brief: safeJsonParse(row.edited_brief_json, {}),
    checklist: safeJsonParse(row.checklist_json, []),
    clarification_responses: safeJsonParse(row.clarification_responses_json, []),
    finalised_brief: row.finalised_brief_json
      ? safeJsonParse(row.finalised_brief_json, null)
      : null,
    current_version: row.current_version || 1,
    version_count: typeof row.version_count === 'number'
      ? row.version_count
      : Array.isArray(versions)
        ? versions.length
        : row.current_version || 1,
    ...(versions ? { versions } : {}),
  };
}

function sanitizeResponses(input) {
  if (!Array.isArray(input)) return [];
  const nowIso = new Date().toISOString();
  return input
    .filter((item) => item && typeof item === 'object' && typeof item.question_id === 'string')
    .slice(0, 200)
    .map((item) => ({
      question_id: item.question_id.trim().slice(0, 100),
      original_question: String(item.original_question ?? '').slice(0, 2000),
      client_response: String(item.client_response ?? '').slice(0, 5000),
      status: ALLOWED_REQ_STATUSES.has(item.status) ? item.status : 'pending',
      notes: String(item.notes ?? '').slice(0, 3000),
      updated_at:
        typeof item.updated_at === 'string' && item.updated_at.trim()
          ? item.updated_at.trim()
          : nowIso,
    }));
}

function sanitizeBriefSections(input, fallback) {
  const keys = [
    'project_overview',
    'project_objectives',
    'confirmed_scope',
    'unresolved_requirements',
    'deliverables',
    'constraints_and_dependencies',
    'timeline',
  ];
  const base = fallback && typeof fallback === 'object' ? fallback : {};
  const result = {};
  for (const key of keys) {
    result[key] = typeof input?.[key] === 'string'
      ? input[key].slice(0, 20000)
      : String(base[key] ?? '');
  }
  return result;
}

function sanitizeChecklist(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item) => item && typeof item === 'object' && typeof item.text === 'string')
    .slice(0, 200)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 100) : `del-${idx + 1}`,
      text: item.text.trim().slice(0, 1000),
      status: item.status === 'Confirmed' ? 'Confirmed' : 'To be confirmed',
      checked: Boolean(item.checked),
      ...(item.isCustom ? { isCustom: true } : {}),
    }));
}

function sanitizeFinalisedData(input, versionNumber) {
  if (!input || typeof input !== 'object') {
    throw new AppError(400, 'Finalised brief details are required.', 'INVALID_FINALISATION');
  }
  const unresolvedItems = Array.isArray(input.unresolved_items)
    ? input.unresolved_items
        .filter((u) => u && typeof u === 'object' && typeof u.label === 'string')
        .slice(0, 200)
        .map((u) => ({
          label: u.label.trim().slice(0, 500),
          status: ALLOWED_REQ_STATUSES.has(u.status) ? u.status : 'pending',
        }))
    : [];

  return {
    finalised_at: new Date().toISOString(),
    version_number: versionNumber,
    agreed_scope: String(input.agreed_scope ?? '').trim().slice(0, 20000),
    deliverables: String(input.deliverables ?? '').trim().slice(0, 15000),
    exclusions: String(input.exclusions ?? '').trim().slice(0, 10000),
    timeline: String(input.timeline ?? '').trim().slice(0, 5000),
    budget: String(input.budget ?? '').trim().slice(0, 2000),
    dependencies: String(input.dependencies ?? '').trim().slice(0, 10000),
    client_name: String(input.client_name ?? '').trim().slice(0, 300),
    client_approval_status: ALLOWED_APPROVAL_STATUSES.has(input.client_approval_status)
      ? input.client_approval_status
      : 'Pending approval',
    client_approval_date: String(input.client_approval_date ?? '').trim().slice(0, 50),
    client_comments: String(input.client_comments ?? '').trim().slice(0, 5000),
    unresolved_count_at_finalisation: unresolvedItems.length,
    unresolved_items: unresolvedItems,
  };
}

export function createBriefFromAnalysis(ownerId, analysis) {
  const db = getDb();
  const id = String(analysis.id || crypto.randomUUID());
  const nowIso = analysis.created_at || new Date().toISOString();
  const title = String(analysis?.project_overview?.title || 'Untitled Project Brief').slice(0, 200);
  const analysisJson = JSON.stringify(analysis);
  const briefJson = JSON.stringify(analysis.project_brief || {});
  const checklistJson = JSON.stringify(analysis.deliverables_checklist || []);
  const responsesJson = '[]';

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO briefs (
         id, owner_id, title, status, source_request, original_analysis_json,
         edited_brief_json, checklist_json, clarification_responses_json,
         finalised_brief_json, current_version, is_deleted, deleted_at, created_at, updated_at
       ) VALUES (?, ?, ?, 'Draft', ?, ?, ?, ?, ?, NULL, 1, 0, NULL, ?, ?)`,
    ).run(
      id,
      ownerId,
      title,
      String(analysis.source_request || ''),
      analysisJson,
      briefJson,
      checklistJson,
      responsesJson,
      nowIso,
      nowIso,
    );

    db.prepare(
      `INSERT INTO brief_versions (
         id, brief_id, owner_id, version_number, label,
         brief_snapshot_json, checklist_snapshot_json, responses_snapshot_json,
         finalised_snapshot_json, is_finalised, created_at
       ) VALUES (?, ?, ?, 1, 'Original AI Analysis', ?, ?, ?, NULL, 0, ?)`,
    ).run(
      crypto.randomUUID(),
      id,
      ownerId,
      briefJson,
      checklistJson,
      responsesJson,
      nowIso,
    );
  });

  tx();
  return getBriefById(ownerId, id);
}

export function listBriefsForUser(ownerId, { deleted = false } = {}) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT b.*, (SELECT COUNT(*) FROM brief_versions v WHERE v.brief_id = b.id) AS version_count
       FROM briefs b
       WHERE b.owner_id = ? AND b.is_deleted = ?
       ORDER BY b.updated_at DESC`,
    )
    .all(ownerId, deleted ? 1 : 0);

  return rows.map((row) => mapBriefRow(row));
}

export function getBriefById(ownerId, briefId) {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM briefs WHERE id = ? AND owner_id = ? LIMIT 1`)
    .get(briefId, ownerId);

  if (!row) {
    throw new AppError(404, 'Project brief not found.', 'BRIEF_NOT_FOUND');
  }

  const versionRows = db
    .prepare(
      `SELECT * FROM brief_versions
       WHERE brief_id = ? AND owner_id = ?
       ORDER BY version_number DESC`,
    )
    .all(briefId, ownerId);

  return mapBriefRow(row, versionRows.map(mapVersionRow));
}

export function updateBrief(ownerId, briefId, payload = {}) {
  const db = getDb();
  const existing = db
    .prepare(`SELECT * FROM briefs WHERE id = ? AND owner_id = ? AND is_deleted = 0 LIMIT 1`)
    .get(briefId, ownerId);

  if (!existing) {
    throw new AppError(404, 'Project brief not found.', 'BRIEF_NOT_FOUND');
  }

  const currentBrief = safeJsonParse(existing.edited_brief_json, {});
  const nextTitle =
    typeof payload.title === 'string' && payload.title.trim()
      ? payload.title.trim().slice(0, 200)
      : existing.title;
  const nextStatus =
    typeof payload.status === 'string' && ALLOWED_STATUSES.has(payload.status)
      ? payload.status
      : existing.status;
  const nextBriefJson =
    payload.edited_brief !== undefined
      ? JSON.stringify(sanitizeBriefSections(payload.edited_brief, currentBrief))
      : existing.edited_brief_json;
  const nextChecklistJson =
    payload.checklist !== undefined
      ? JSON.stringify(sanitizeChecklist(payload.checklist))
      : existing.checklist_json;
  const nextResponsesJson =
    payload.clarification_responses !== undefined
      ? JSON.stringify(sanitizeResponses(payload.clarification_responses))
      : existing.clarification_responses_json;
  const nowIso = new Date().toISOString();

  // Never overwrite source_request or original_analysis_json.
  db.prepare(
    `UPDATE briefs
     SET title = ?, status = ?, edited_brief_json = ?, checklist_json = ?,
         clarification_responses_json = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`,
  ).run(
    nextTitle,
    nextStatus,
    nextBriefJson,
    nextChecklistJson,
    nextResponsesJson,
    nowIso,
    briefId,
    ownerId,
  );

  return getBriefById(ownerId, briefId);
}

export function saveBriefVersion(ownerId, briefId, payload = {}) {
  const db = getDb();
  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    const existing = db
      .prepare(`SELECT * FROM briefs WHERE id = ? AND owner_id = ? AND is_deleted = 0 LIMIT 1`)
      .get(briefId, ownerId);

    if (!existing) {
      throw new AppError(404, 'Project brief not found.', 'BRIEF_NOT_FOUND');
    }

    const currentBrief = safeJsonParse(existing.edited_brief_json, {});
    const briefJson =
      payload.edited_brief !== undefined
        ? JSON.stringify(sanitizeBriefSections(payload.edited_brief, currentBrief))
        : existing.edited_brief_json;
    const checklistJson =
      payload.checklist !== undefined
        ? JSON.stringify(sanitizeChecklist(payload.checklist))
        : existing.checklist_json;
    const responsesJson =
      payload.clarification_responses !== undefined
        ? JSON.stringify(sanitizeResponses(payload.clarification_responses))
        : existing.clarification_responses_json;

    const maxRow = db
      .prepare(`SELECT COALESCE(MAX(version_number), 1) AS max_ver FROM brief_versions WHERE brief_id = ?`)
      .get(briefId);
    const nextVersion = Number(maxRow?.max_ver || 1) + 1;
    const label =
      typeof payload.label === 'string' && payload.label.trim()
        ? payload.label.trim().slice(0, 120)
        : `Revised Brief v${nextVersion}`;

    db.prepare(
      `INSERT INTO brief_versions (
         id, brief_id, owner_id, version_number, label,
         brief_snapshot_json, checklist_snapshot_json, responses_snapshot_json,
         finalised_snapshot_json, is_finalised, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?)`,
    ).run(
      crypto.randomUUID(),
      briefId,
      ownerId,
      nextVersion,
      label,
      briefJson,
      checklistJson,
      responsesJson,
      nowIso,
    );

    const nextStatus = existing.status === 'Draft' ? 'In Review' : existing.status;
    db.prepare(
      `UPDATE briefs
       SET edited_brief_json = ?, checklist_json = ?, clarification_responses_json = ?,
           current_version = ?, status = ?, updated_at = ?
       WHERE id = ? AND owner_id = ?`,
    ).run(
      briefJson,
      checklistJson,
      responsesJson,
      nextVersion,
      nextStatus,
      nowIso,
      briefId,
      ownerId,
    );
  });

  tx();
  return getBriefById(ownerId, briefId);
}

export function finaliseBrief(ownerId, briefId, payload = {}) {
  const db = getDb();
  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    const existing = db
      .prepare(`SELECT * FROM briefs WHERE id = ? AND owner_id = ? AND is_deleted = 0 LIMIT 1`)
      .get(briefId, ownerId);

    if (!existing) {
      throw new AppError(404, 'Project brief not found.', 'BRIEF_NOT_FOUND');
    }

    const maxRow = db
      .prepare(`SELECT COALESCE(MAX(version_number), 1) AS max_ver FROM brief_versions WHERE brief_id = ?`)
      .get(briefId);
    const nextVersion = Number(maxRow?.max_ver || 1) + 1;

    const finalised = sanitizeFinalisedData(payload.finalised_brief, nextVersion);
    const finalisedJson = JSON.stringify(finalised);
    const currentBrief = safeJsonParse(existing.edited_brief_json, {});
    const briefJson =
      payload.edited_brief !== undefined
        ? JSON.stringify(sanitizeBriefSections(payload.edited_brief, currentBrief))
        : existing.edited_brief_json;
    const checklistJson =
      payload.checklist !== undefined
        ? JSON.stringify(sanitizeChecklist(payload.checklist))
        : existing.checklist_json;
    const responsesJson =
      payload.clarification_responses !== undefined
        ? JSON.stringify(sanitizeResponses(payload.clarification_responses))
        : existing.clarification_responses_json;

    db.prepare(
      `INSERT INTO brief_versions (
         id, brief_id, owner_id, version_number, label,
         brief_snapshot_json, checklist_snapshot_json, responses_snapshot_json,
         finalised_snapshot_json, is_finalised, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    ).run(
      crypto.randomUUID(),
      briefId,
      ownerId,
      nextVersion,
      `Finalised Brief v${nextVersion}`,
      briefJson,
      checklistJson,
      responsesJson,
      finalisedJson,
      nowIso,
    );

    db.prepare(
      `UPDATE briefs
       SET edited_brief_json = ?, checklist_json = ?, clarification_responses_json = ?,
           finalised_brief_json = ?, current_version = ?, status = 'Finalised', updated_at = ?
       WHERE id = ? AND owner_id = ?`,
    ).run(
      briefJson,
      checklistJson,
      responsesJson,
      finalisedJson,
      nextVersion,
      nowIso,
      briefId,
      ownerId,
    );
  });

  tx();
  return getBriefById(ownerId, briefId);
}

export function softDeleteBrief(ownerId, briefId) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE briefs SET is_deleted = 1, deleted_at = ?, updated_at = ?
       WHERE id = ? AND owner_id = ? AND is_deleted = 0`,
    )
    .run(nowIso, nowIso, briefId, ownerId);

  if (result.changes === 0) {
    throw new AppError(404, 'Project brief not found.', 'BRIEF_NOT_FOUND');
  }

  return { deleted_at: nowIso };
}

export function restoreBrief(ownerId, briefId) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE briefs SET is_deleted = 0, deleted_at = NULL, updated_at = ?
       WHERE id = ? AND owner_id = ? AND is_deleted = 1`,
    )
    .run(nowIso, briefId, ownerId);

  if (result.changes === 0) {
    throw new AppError(404, 'Brief not found in Trash.', 'BRIEF_NOT_FOUND');
  }

  return getBriefById(ownerId, briefId);
}

export function permanentlyDeleteBrief(ownerId, briefId) {
  const db = getDb();
  const result = db
    .prepare(`DELETE FROM briefs WHERE id = ? AND owner_id = ? AND is_deleted = 1`)
    .run(briefId, ownerId);

  if (result.changes === 0) {
    throw new AppError(404, 'Brief not found in Trash.', 'BRIEF_NOT_FOUND');
  }
}

export function emptyUserTrash(ownerId) {
  const db = getDb();
  db.prepare(`DELETE FROM briefs WHERE owner_id = ? AND is_deleted = 1`).run(ownerId);
}
