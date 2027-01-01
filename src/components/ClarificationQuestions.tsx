import { useState } from 'react';
import {
  Copy,
  Check,
  MessageSquarePlus,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  Ban,
  ArrowDownToLine,
} from 'lucide-react';
import {
  ClarificationQuestion,
  ClientClarificationResponse,
  QuestionPriority,
  REQUIREMENT_STATUS_LABELS,
  RequirementStatus,
} from '../types/brief';

interface ClarificationQuestionsProps {
  questions: ClarificationQuestion[];
  responses?: ClientClarificationResponse[];
  onUpsertResponse?: (response: ClientClarificationResponse) => void;
  onApplyConfirmedToBrief?: () => void;
}

const PRIORITY_STYLES: Record<QuestionPriority, string> = {
  High: 'text-[#9F3A00]',
  Medium: 'text-[#2457E6]',
  Low: 'text-[#526478]',
};

const STATUS_BADGE_STYLES: Record<RequirementStatus, string> = {
  confirmed_original: 'bg-[#EBF7F1] text-[#1E6B4F] border-[#A8DFC8]',
  confirmed_client: 'bg-[#EBF7F1] text-[#1E6B4F] border-[#A8DFC8]',
  pending: 'bg-[#FFF5E8] text-[#8A4A00] border-[#FFB45C]',
  excluded: 'bg-[#F8F7F2] text-[#526478] border-[#CBD5E1]',
};

function formatUpdatedAt(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function ClarificationQuestions({
  questions,
  responses = [],
  onUpsertResponse,
  onApplyConfirmedToBrief,
}: ClarificationQuestionsProps) {
  const [filter, setFilter] = useState<'All' | QuestionPriority>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState(false);

  const responseMap = new Map<string, ClientClarificationResponse>();
  for (const r of responses) {
    responseMap.set(r.question_id, r);
  }

  const visible =
    filter === 'All' ? questions : questions.filter((q) => q.priority === filter);

  const confirmedCount = questions.filter((q) => {
    const r = responseMap.get(q.id);
    return r && (r.status === 'confirmed_client' || r.status === 'confirmed_original');
  }).length;
  const excludedCount = questions.filter((q) => responseMap.get(q.id)?.status === 'excluded').length;
  const pendingCount = questions.length - confirmedCount - excludedCount;
  const hasClientConfirmedText = responses.some(
    (r) => r.status === 'confirmed_client' && r.client_response.trim().length > 0,
  );

  const copySingle = async (q: ClarificationQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedId(q.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const copyAll = async () => {
    const formatted = visible
      .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1800);
  };

  const updateField = (
    q: ClarificationQuestion,
    patch: Partial<Pick<ClientClarificationResponse, 'client_response' | 'status' | 'notes'>>,
  ) => {
    if (!onUpsertResponse) return;
    const existing = responseMap.get(q.id);
    onUpsertResponse({
      question_id: q.id,
      original_question: q.question,
      client_response: patch.client_response ?? existing?.client_response ?? '',
      status: patch.status ?? existing?.status ?? 'pending',
      notes: patch.notes ?? existing?.notes ?? '',
      updated_at: new Date().toISOString(),
    });
  };

  const handleApplyConfirmed = () => {
    if (!onApplyConfirmedToBrief) return;
    onApplyConfirmedToBrief();
    setAppliedBanner(true);
    window.setTimeout(() => setAppliedBanner(false), 4000);
  };

  return (
    <section
      id="section-questions"
      className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.14)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#EEF2F6] pb-5">
        <div>
          <p className="text-[12px] font-semibold text-[#2457E6]">
            Clarification questions &amp; client responses
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            Prioritised follow-ups
          </p>
          <h3 className="mt-1 text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#26364A]">
            Questions to ask before development starts
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onApplyConfirmedToBrief && hasClientConfirmedText && (
            <button
              type="button"
              onClick={handleApplyConfirmed}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#A8DFC8] bg-[#EBF7F1] px-4 text-[13px] font-semibold text-[#1E6B4F] hover:bg-[#DCF1E7] transition-colors whitespace-nowrap"
            >
              <ArrowDownToLine className="h-4 w-4" />
              Add confirmed responses to brief
            </button>
          )}
          <button
            type="button"
            onClick={copyAll}
            disabled={visible.length === 0}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2] px-4 text-[13px] font-semibold text-[#26364A] hover:border-[#2457E6]/45 hover:text-[#2457E6] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            {copiedAll ? (
              <>
                <Check className="h-4 w-4 text-[#1E6B4F]" />
                Copied {visible.length} questions
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy visible list
              </>
            )}
          </button>
        </div>
      </div>

      {appliedBanner && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-[#A8DFC8] bg-[#EBF7F1] px-4 py-2.5 text-[13px] font-medium text-[#1E6B4F]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Client-confirmed responses have been appended to the Confirmed Scope section of your project brief for review.
        </div>
      )}

      {/* Priority filter + Live Clarification Tracking Summary */}
      <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F8F7F2] p-1 w-fit">
          {(['All', 'High', 'Medium', 'Low'] as const).map((level) => {
            const count =
              level === 'All'
                ? questions.length
                : questions.filter((q) => q.priority === level).length;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setFilter(level)}
                className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all whitespace-nowrap tabular-nums ${
                  filter === level
                    ? 'bg-white text-[#26364A] shadow-[0_2px_6px_rgba(38,54,74,0.08)]'
                    : 'text-[#526478] hover:text-[#26364A]'
                }`}
              >
                {level} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#EBF7F1] px-2.5 py-1 text-[#1E6B4F]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {confirmedCount} Confirmed
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF5E8] px-2.5 py-1 text-[#8A4A00]">
            <Clock className="h-3.5 w-3.5" />
            {pendingCount} Pending
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#F8F7F2] px-2.5 py-1 text-[#526478]">
            <Ban className="h-3.5 w-3.5" />
            {excludedCount} Excluded
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 text-[14px] text-[#526478]">
          No questions in this priority tier.
        </p>
      ) : (
        <ol className="mt-5 divide-y divide-[#EEF2F6]">
          {visible.map((q, idx) => {
            const rec = responseMap.get(q.id);
            const status: RequirementStatus = rec?.status ?? 'pending';
            const isExpanded = expandedId === q.id;
            const hasResponse = Boolean(rec?.client_response?.trim());

            return (
              <li key={q.id} className="py-4 first:pt-2 last:pb-1 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FE] font-mono text-[12px] font-medium text-[#2457E6] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
                        <span className={`font-bold ${PRIORITY_STYLES[q.priority]}`}>
                          {q.priority} priority
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="text-[#66788D]">{q.related_to}</span>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_STYLES[status]}`}
                        >
                          {REQUIREMENT_STATUS_LABELS[status]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[15px] font-semibold text-[#26364A] leading-snug">
                        {q.question}
                      </p>
                      <p className="mt-1 text-[13px] text-[#526478] leading-relaxed">
                        {q.context}
                      </p>

                      {!isExpanded && hasResponse && rec && (
                        <div className="mt-2.5 rounded-xl border border-[#DCE2EB] bg-[#F8F7F2] px-3.5 py-2.5 text-[13px] text-[#26364A]">
                          <p className="font-semibold text-[11.5px] uppercase tracking-[0.04em] text-[#526478]">
                            Client Response
                          </p>
                          <p className="mt-0.5 whitespace-pre-line">{rec.client_response}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start">
                    {onUpsertResponse && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : q.id)}
                        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
                          isExpanded
                            ? 'border-[#2457E6] bg-[#EAF2FE] text-[#2457E6]'
                            : 'border-[#D8DEE7] bg-[#F8F7F2] text-[#26364A] hover:border-[#2457E6] hover:text-[#2457E6]'
                        }`}
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        {hasResponse ? 'Edit response' : 'Add response'}
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => copySingle(q)}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-white px-3 text-[12.5px] font-semibold text-[#526478] hover:border-[#2457E6] hover:text-[#2457E6] transition-colors whitespace-nowrap"
                      aria-label={`Copy question ${idx + 1}`}
                    >
                      {copiedId === q.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#1E6B4F]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Client Clarification Editor */}
                {isExpanded && onUpsertResponse && (
                  <div className="ml-0 sm:ml-[42px] rounded-2xl border border-[#DCE2EB] bg-[#F8F7F2]/90 p-4 space-y-3.5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66788D]">
                        Original Question (Read-only)
                      </p>
                      <p className="mt-1 text-[13px] font-medium text-[#26364A]">{q.question}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div className="md:col-span-2">
                        <label
                          htmlFor={`response-${q.id}`}
                          className="block text-[12px] font-bold text-[#26364A]"
                        >
                          Client Response
                        </label>
                        <textarea
                          id={`response-${q.id}`}
                          rows={3}
                          value={rec?.client_response ?? ''}
                          onChange={(e) => updateField(q, { client_response: e.target.value })}
                          placeholder="Paste or enter the client's actual answer. Never assume approval without explicit confirmation."
                          className="mt-1 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 py-2 text-[13px] text-[#26364A] placeholder:text-[#8A98A9] focus:border-[#2457E6] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`status-${q.id}`}
                          className="block text-[12px] font-bold text-[#26364A]"
                        >
                          Requirement Status
                        </label>
                        <select
                          id={`status-${q.id}`}
                          value={status}
                          onChange={(e) =>
                            updateField(q, { status: e.target.value as RequirementStatus })
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 text-[13px] font-medium text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                        >
                          {(Object.keys(REQUIREMENT_STATUS_LABELS) as RequirementStatus[]).map(
                            (key) => (
                              <option key={key} value={key}>
                                {REQUIREMENT_STATUS_LABELS[key]}
                              </option>
                            ),
                          )}
                        </select>
                        <p className="mt-1.5 text-[11.5px] text-[#66788D] leading-snug">
                          AI suggestions remain pending until you explicitly mark them confirmed or excluded.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div className="flex-1">
                        <label
                          htmlFor={`notes-${q.id}`}
                          className="block text-[12px] font-bold text-[#26364A]"
                        >
                          Internal Notes (optional)
                        </label>
                        <input
                          id={`notes-${q.id}`}
                          type="text"
                          value={rec?.notes ?? ''}
                          onChange={(e) => updateField(q, { notes: e.target.value })}
                          placeholder="Call date, decision context, or follow-up reminder..."
                          className="mt-1 h-9 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 text-[13px] text-[#26364A] placeholder:text-[#8A98A9] focus:border-[#2457E6] focus:outline-none"
                        />
                      </div>
                      {rec?.updated_at && (
                        <p className="text-[11.5px] text-[#66788D] whitespace-nowrap pb-1.5">
                          Last updated {formatUpdatedAt(rec.updated_at)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
