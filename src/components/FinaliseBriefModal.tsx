import { useEffect, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import {
  AnalysisResult,
  ClientClarificationResponse,
  FinalisedBriefData,
  ProjectBriefSections,
  REQUIREMENT_STATUS_LABELS,
  RequirementStatus,
} from '../types/brief';

interface FinaliseBriefModalProps {
  open: boolean;
  onClose: () => void;
  result: AnalysisResult;
  editedBrief: ProjectBriefSections;
  clarificationResponses: ClientClarificationResponse[];
  existingFinalised: FinalisedBriefData | null;
  onConfirmFinalise: (
    payload: Omit<
      FinalisedBriefData,
      'finalised_at' | 'version_number' | 'unresolved_count_at_finalisation'
    >,
  ) => Promise<boolean>;
}

export function FinaliseBriefModal({
  open,
  onClose,
  result,
  editedBrief,
  clarificationResponses,
  existingFinalised,
  onConfirmFinalise,
}: FinaliseBriefModalProps) {
  const [agreedScope, setAgreedScope] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [exclusions, setExclusions] = useState('');
  const [timeline, setTimeline] = useState('');
  const [budget, setBudget] = useState('');
  const [dependencies, setDependencies] = useState('');
  const [clientName, setClientName] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<
    'Pending approval' | 'Approved' | 'Approved with conditions'
  >('Pending approval');
  const [approvalDate, setApprovalDate] = useState('');
  const [clientComments, setClientComments] = useState('');
  const [ackUnresolved, setAckUnresolved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const responseMap = new Map<string, ClientClarificationResponse>();
  for (const r of clarificationResponses) {
    responseMap.set(r.question_id, r);
  }

  const unresolvedQuestions = result.clarification_questions.filter((q) => {
    const rec = responseMap.get(q.id);
    return !rec || rec.status === 'pending';
  });

  const excludedItems = clarificationResponses.filter((r) => r.status === 'excluded');

  useEffect(() => {
    if (!open) return;
    setAgreedScope(existingFinalised?.agreed_scope ?? editedBrief.confirmed_scope ?? '');
    setDeliverables(existingFinalised?.deliverables ?? editedBrief.deliverables ?? '');
    setExclusions(
      existingFinalised?.exclusions ??
        excludedItems
          .map(
            (e) =>
              `- ${e.original_question}${e.client_response.trim() ? ` (${e.client_response.trim()})` : ''}`,
          )
          .join('\n'),
    );
    setTimeline(existingFinalised?.timeline ?? editedBrief.timeline ?? '');
    // Never invent a budget value — leave empty unless explicitly provided
    setBudget(existingFinalised?.budget ?? '');
    setDependencies(
      existingFinalised?.dependencies ?? editedBrief.constraints_and_dependencies ?? '',
    );
    setClientName(existingFinalised?.client_name ?? '');
    setApprovalStatus(existingFinalised?.client_approval_status ?? 'Pending approval');
    setApprovalDate(existingFinalised?.client_approval_date ?? '');
    setClientComments(existingFinalised?.client_comments ?? '');
    setAckUnresolved(false);
    setError(null);
    setSubmitting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const canProceed =
    agreedScope.trim().length > 0 &&
    (unresolvedQuestions.length === 0 || ackUnresolved) &&
    !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedScope.trim()) {
      setError('Agreed scope is required before finalising the brief.');
      return;
    }
    if (unresolvedQuestions.length > 0 && !ackUnresolved) {
      setError(
        'Please acknowledge that unresolved questions will remain explicitly marked as Pending.',
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    const unresolvedPayload: { label: string; status: RequirementStatus }[] = [
      ...unresolvedQuestions.map((q) => ({
        label: q.question,
        status: 'pending' as RequirementStatus,
      })),
      ...excludedItems.map((item) => ({
        label: item.original_question,
        status: 'excluded' as RequirementStatus,
      })),
    ];

    const ok = await onConfirmFinalise({
      agreed_scope: agreedScope.trim(),
      deliverables: deliverables.trim(),
      exclusions: exclusions.trim(),
      timeline: timeline.trim(),
      budget: budget.trim(),
      dependencies: dependencies.trim(),
      client_name: clientName.trim(),
      client_approval_status: approvalStatus,
      client_approval_date: approvalDate.trim(),
      client_comments: clientComments.trim(),
      unresolved_items: unresolvedPayload,
    });

    setSubmitting(false);
    if (ok) {
      onClose();
    } else {
      setError('Could not finalise the project brief. Please check your connection and try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182230]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finalise-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-[740px] flex-col rounded-[26px] border border-[#DCE2EB] bg-white shadow-[0_32px_72px_-24px_rgba(24,34,48,0.45)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF2F6] bg-[#F8F7F2] px-6 py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1E6B4F]">
              <ShieldCheck className="h-4 w-4" />
              Finalise Project Brief
            </p>
            <h2
              id="finalise-modal-title"
              className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#26364A]"
            >
              Confirm agreed scope &amp; save finalised snapshot
            </h2>
            <p className="mt-1 text-[13px] text-[#526478]">
              Saves a permanent finalised version while preserving Version 1 (Original AI Analysis) untouched. No budget, timeline, or approval is assumed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close finalise dialog"
            className="rounded-lg p-1.5 text-[#66788D] hover:bg-white hover:text-[#26364A] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Unresolved questions warning */}
          {unresolvedQuestions.length > 0 ? (
            <div className="rounded-2xl border border-[#FFB45C] bg-[#FFF5E8] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#8A4A00] mt-0.5" />
                <div>
                  <p className="text-[13.5px] font-bold text-[#663600]">
                    {unresolvedQuestions.length} unresolved{' '}
                    {unresolvedQuestions.length === 1 ? 'question remains' : 'questions remain'} open
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#8A4A00]">
                    Items below are not yet confirmed or excluded. You can still finalise if they are explicitly carried forward as <strong>{REQUIREMENT_STATUS_LABELS.pending}</strong>.
                  </p>
                </div>
              </div>
              <ul className="max-h-32 overflow-y-auto space-y-1.5 pl-7 text-[12.5px] text-[#663600] list-disc">
                {unresolvedQuestions.map((q) => (
                  <li key={q.id}>
                    <span className="font-semibold">[{q.priority}]</span> {q.question}
                  </li>
                ))}
              </ul>
              <label className="flex items-start gap-2.5 rounded-xl bg-white/80 border border-[#FFD5A3] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ackUnresolved}
                  onChange={(e) => setAckUnresolved(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#B86200] text-[#2457E6] focus:ring-[#2457E6]"
                />
                <span className="text-[12.5px] font-medium text-[#26364A]">
                  I acknowledge that these {unresolvedQuestions.length} open{' '}
                  {unresolvedQuestions.length === 1 ? 'item stays' : 'items stay'} explicitly marked as{' '}
                  <strong>Pending</strong> (not assumed approved) in this finalised snapshot.
                </span>
              </label>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#A8DFC8] bg-[#EBF7F1] px-4 py-3 text-[13px] font-medium text-[#1E6B4F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All clarification questions have been explicitly marked confirmed or excluded.
            </div>
          )}

          {/* Core Scope Fields */}
          <div className="space-y-4">
            <div>
              <label htmlFor="final-scope" className="block text-[13px] font-bold text-[#26364A]">
                Final Agreed Scope <span className="text-[#9F3A00]">*</span>
              </label>
              <textarea
                id="final-scope"
                rows={3}
                value={agreedScope}
                onChange={(e) => setAgreedScope(e.target.value)}
                required
                placeholder="State only requirements explicitly confirmed from the request or by the client."
                className="mt-1.5 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 py-2.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="final-deliverables" className="block text-[13px] font-bold text-[#26364A]">
                  Deliverables
                </label>
                <textarea
                  id="final-deliverables"
                  rows={3}
                  value={deliverables}
                  onChange={(e) => setDeliverables(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 py-2.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="final-exclusions" className="block text-[13px] font-bold text-[#26364A]">
                  Exclusions (Out of Scope)
                </label>
                <textarea
                  id="final-exclusions"
                  rows={3}
                  value={exclusions}
                  onChange={(e) => setExclusions(e.target.value)}
                  placeholder="Optional — list items explicitly excluded from scope."
                  className="mt-1.5 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 py-2.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="final-timeline" className="block text-[13px] font-bold text-[#26364A]">
                  Timeline (optional)
                </label>
                <input
                  id="final-timeline"
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="Leave blank if not agreed"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="final-budget" className="block text-[13px] font-bold text-[#26364A]">
                  Budget (only if supplied)
                </label>
                <input
                  id="final-budget"
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Leave blank if not supplied"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="final-dependencies" className="block text-[13px] font-bold text-[#26364A]">
                Dependencies &amp; Constraints
              </label>
              <textarea
                id="final-dependencies"
                rows={2}
                value={dependencies}
                onChange={(e) => setDependencies(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D8DEE7] bg-white px-3.5 py-2.5 text-[13.5px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
              />
            </div>

            {/* Client Approval Section */}
            <div className="rounded-2xl border border-[#E2E6EC] bg-[#F8F7F2]/75 p-4 space-y-3.5">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#526478]">
                Client Approval Information
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="final-client-name" className="block text-[12px] font-semibold text-[#26364A]">
                    Client Name / Org
                  </label>
                  <input
                    id="final-client-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 text-[13px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="final-approval-status" className="block text-[12px] font-semibold text-[#26364A]">
                    Approval Status
                  </label>
                  <select
                    id="final-approval-status"
                    value={approvalStatus}
                    onChange={(e) =>
                      setApprovalStatus(
                        e.target.value as 'Pending approval' | 'Approved' | 'Approved with conditions',
                      )
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 text-[13px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                  >
                    <option value="Pending approval">Pending approval</option>
                    <option value="Approved">Approved</option>
                    <option value="Approved with conditions">Approved with conditions</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="final-approval-date" className="block text-[12px] font-semibold text-[#26364A]">
                    Approval Date
                  </label>
                  <input
                    id="final-approval-date"
                    type="date"
                    value={approvalDate}
                    onChange={(e) => setApprovalDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 text-[13px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="final-comments" className="block text-[12px] font-semibold text-[#26364A]">
                  Client Comments (optional)
                </label>
                <textarea
                  id="final-comments"
                  rows={2}
                  value={clientComments}
                  onChange={(e) => setClientComments(e.target.value)}
                  placeholder="Record any explicit sign-off comments or conditions."
                  className="mt-1 w-full rounded-xl border border-[#D8DEE7] bg-white px-3 py-2 text-[13px] text-[#26364A] focus:border-[#2457E6] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#FFB45C] bg-[#FFF5E8] px-3.5 py-2.5 text-[13px] font-medium text-[#8A4A00]">
              {error}
            </p>
          )}

          {/* Footer actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 border-t border-[#EEF2F6] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 rounded-xl border border-[#D8DEE7] bg-white px-5 text-[14px] font-semibold text-[#526478] hover:text-[#26364A] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canProceed}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1E6B4F] px-5 text-[14px] font-semibold text-white hover:bg-[#17553E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finalising…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Save Finalised Brief
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
