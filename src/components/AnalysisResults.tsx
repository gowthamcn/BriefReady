import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  Info,
  X,
  Save,
  ShieldCheck,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  AnalysisResult,
  BriefStatus,
  BriefVersionRecord,
  ClientClarificationResponse,
  DeliverableChecklistItem,
  FinalisedBriefData,
  ProjectBriefSections,
} from '../types/brief';
import { ProjectOverview } from './ProjectOverview';
import { ConfirmedRequirements } from './ConfirmedRequirements';
import { UnclearRequirements } from './UnclearRequirements';
import { MissingRequirements } from './MissingRequirements';
import { AmbiguitySection } from './AmbiguitySection';
import { ClarificationQuestions } from './ClarificationQuestions';
import { EditableProjectBrief } from './EditableProjectBrief';
import { DeliverablesChecklist } from './DeliverablesChecklist';
import { PdfExportMenu } from './PdfExportMenu';
import { FinaliseBriefModal } from './FinaliseBriefModal';
import { VersionHistoryPanel } from './VersionHistoryPanel';

export type SaveIndicatorState = 'idle' | 'saving' | 'saved' | 'error';

interface AnalysisResultsProps {
  result: AnalysisResult;
  editedBrief: ProjectBriefSections;
  checklist: DeliverableChecklistItem[];
  status?: BriefStatus;
  versionNumber?: number;
  versions?: BriefVersionRecord[];
  clarificationResponses?: ClientClarificationResponse[];
  finalisedBrief?: FinalisedBriefData | null;
  saveState?: SaveIndicatorState;
  saveError?: string | null;
  onUpdateBrief: (updated: ProjectBriefSections) => void;
  onResetBrief: () => void;
  onUpdateChecklist: (updated: DeliverableChecklistItem[]) => void;
  onUpsertClarificationResponse?: (response: ClientClarificationResponse) => void;
  onApplyConfirmedToBrief?: () => void;
  onSaveRevision?: (label?: string) => Promise<boolean>;
  onFinaliseBrief?: (
    payload: Omit<
      FinalisedBriefData,
      'finalised_at' | 'version_number' | 'unresolved_count_at_finalisation'
    >,
  ) => Promise<boolean>;
  onRestoreVersion?: (version: BriefVersionRecord) => void;
  onBackToWorkspace: () => void;
  onStartNewAnalysis: () => void;
}

type BucketFilter = 'all' | 'confirmed' | 'unclear' | 'missing';

function renderHighlightedRequest(
  source: string,
  phrase: string | null,
  tone: 'mint' | 'orange' | null,
) {
  if (!phrase || !tone) return source;
  const idx = source.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) return source;

  const before = source.slice(0, idx);
  const match = source.slice(idx, idx + phrase.length);
  const after = source.slice(idx + phrase.length);

  const highlightClass =
    tone === 'mint'
      ? 'bg-[#A8DFC8]/70 text-[#14533C] ring-2 ring-[#1E6B4F]/35'
      : 'bg-[#FFB45C]/45 text-[#663600] ring-2 ring-[#B86200]/35';

  return (
    <>
      {before}
      <mark className={`rounded px-1 py-0.5 font-semibold ${highlightClass}`}>{match}</mark>
      {after}
    </>
  );
}

export function AnalysisResults({
  result,
  editedBrief,
  checklist,
  status = 'Draft',
  versionNumber = 1,
  versions = [],
  clarificationResponses = [],
  finalisedBrief = null,
  saveState = 'idle',
  saveError = null,
  onUpdateBrief,
  onResetBrief,
  onUpdateChecklist,
  onUpsertClarificationResponse,
  onApplyConfirmedToBrief,
  onSaveRevision,
  onFinaliseBrief,
  onRestoreVersion,
  onBackToWorkspace,
  onStartNewAnalysis,
}: AnalysisResultsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [requestOpen, setRequestOpen] = useState(true);
  const [highlighted, setHighlighted] = useState<{
    phrase: string | null;
    tone: 'mint' | 'orange' | null;
  }>({ phrase: null, tone: null });
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [finaliseOpen, setFinaliseOpen] = useState(false);
  const [savingRevision, setSavingRevision] = useState(false);
  const [revisionSavedNote, setRevisionSavedNote] = useState<string | null>(null);

  const handleHighlightEvidence = (phrase: string, tone: 'mint' | 'orange') => {
    setRequestOpen(true);
    setHighlighted({ phrase, tone });
    const el = document.getElementById('original-request-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToBucket = (bucket: 'confirmed' | 'unclear' | 'missing') => {
    setBucketFilter(bucket);
    window.setTimeout(() => scrollToId('requirements-section'), 40);
  };

  const handleQuickSaveRevision = async () => {
    if (!onSaveRevision || savingRevision) return;
    setSavingRevision(true);
    setRevisionSavedNote(null);
    const ok = await onSaveRevision();
    setSavingRevision(false);
    if (ok) {
      setRevisionSavedNote('Saved new revision snapshot.');
      window.setTimeout(() => setRevisionSavedNote(null), 4000);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredConfirmed = result.confirmed_requirements.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.requirement.toLowerCase().includes(normalizedQuery) ||
      item.evidence_phrase.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredUnclear = result.unclear_requirements.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.requirement.toLowerCase().includes(normalizedQuery) ||
      item.evidence_phrase.toLowerCase().includes(normalizedQuery) ||
      item.reason_unclear.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredMissing = result.missing_requirements.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.missing_item.toLowerCase().includes(normalizedQuery) ||
      item.why_it_matters.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const isFinalised = status === 'Finalised' || Boolean(finalisedBrief);

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-[1200px] px-5 sm:px-8 py-9 sm:py-12 space-y-9"
    >
      {/* Results Header */}
      <div className="no-print space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#526478] hover:text-[#2457E6] transition-colors mb-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to My Briefs
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold tracking-[-0.025em] leading-[1.12] text-[#26364A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Requirement Analysis
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] font-bold ${
                  isFinalised
                    ? 'bg-[#EBF7F1] border-[#A8DFC8] text-[#1E6B4F]'
                    : 'bg-[#EAF2FE] border-[#CFE0FA] text-[#2457E6]'
                }`}
              >
                {isFinalised && <ShieldCheck className="h-3.5 w-3.5" />}
                {status}
              </span>
              <span className="rounded-lg border border-[#E2E6EC] bg-white px-2.5 py-1 font-mono text-[12px] font-bold text-[#526478] tabular-nums">
                v{versionNumber}
              </span>
            </div>

            {/* Subtle save status indicator */}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px]">
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1.5 text-[#526478]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2457E6]" />
                  Saving changes…
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[#1E6B4F] font-medium">
                  <Check className="h-3.5 w-3.5" />
                  All changes saved
                </span>
              )}
              {saveState === 'error' && (
                <span className="inline-flex items-center gap-1 text-[#8A4A00] font-medium">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {saveError || 'Could not save latest changes.'}
                </span>
              )}
              {revisionSavedNote && (
                <span className="inline-flex items-center gap-1 text-[#1E6B4F] font-medium">
                  <Check className="h-3.5 w-3.5" />
                  {revisionSavedNote}
                </span>
              )}
            </div>
          </div>

          {/* Primary Action Toolbar */}
          <div className="flex flex-wrap items-start gap-2.5">
            <PdfExportMenu
              result={result}
              editedBrief={editedBrief}
              checklist={checklist}
              clarificationResponses={clarificationResponses}
              finalisedBrief={finalisedBrief}
              status={status}
              versionNumber={versionNumber}
            />

            {onSaveRevision && (
              <button
                type="button"
                onClick={() => void handleQuickSaveRevision()}
                disabled={savingRevision}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13.5px] font-semibold text-[#26364A] hover:border-[#2457E6]/45 hover:text-[#2457E6] disabled:opacity-55 transition-colors whitespace-nowrap"
              >
                {savingRevision ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Revision
              </button>
            )}

            {onFinaliseBrief && (
              <button
                type="button"
                onClick={() => setFinaliseOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1E6B4F] px-4 text-[13.5px] font-semibold text-white hover:bg-[#17553E] transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4" />
                {finalisedBrief ? 'Update Finalised Brief' : 'Finalise Project Brief'}
              </button>
            )}

            <button
              type="button"
              onClick={onStartNewAnalysis}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2] px-4 text-[13.5px] font-semibold text-[#526478] hover:border-[#2457E6]/45 hover:text-[#2457E6] transition-all whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              New Analysis
            </button>
          </div>
        </div>

        {/* Finalised Brief Summary Banner */}
        {finalisedBrief && (
          <div className="rounded-2xl border border-[#A8DFC8] bg-[#EBF7F1] p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-[14px] font-bold text-[#14533C]">
                <ShieldCheck className="h-4 w-4" />
                Finalised Brief Snapshot (v{finalisedBrief.version_number})
              </p>
              <span className="rounded-md bg-white/85 border border-[#A8DFC8] px-2.5 py-0.5 text-[12px] font-semibold text-[#1E6B4F]">
                Approval: {finalisedBrief.client_approval_status}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px] text-[#14533C]">
              <div>
                <span className="font-bold block text-[11px] uppercase tracking-[0.04em] text-[#1E6B4F]">
                  Client
                </span>
                {finalisedBrief.client_name || 'Not specified'}
              </div>
              <div>
                <span className="font-bold block text-[11px] uppercase tracking-[0.04em] text-[#1E6B4F]">
                  Budget
                </span>
                {finalisedBrief.budget || 'Not supplied'}
              </div>
              <div>
                <span className="font-bold block text-[11px] uppercase tracking-[0.04em] text-[#1E6B4F]">
                  Unresolved Items Carried Forward
                </span>
                {finalisedBrief.unresolved_count_at_finalisation}
              </div>
            </div>
          </div>
        )}

        {result.demo_notice && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#EAF2FE] border border-[#CFE0FA] px-4 py-3 text-[13px] leading-relaxed text-[#26364A]">
            <Info className="h-4 w-4 shrink-0 text-[#2457E6] mt-0.5" />
            <p>{result.demo_notice}</p>
          </div>
        )}

        {/* Quick section jump bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'section-overview', label: 'Overview' },
            { id: 'requirements-section', label: 'Requirements' },
            { id: 'section-ambiguities', label: 'Ambiguities' },
            { id: 'section-questions', label: 'Questions & Responses' },
            { id: 'section-brief', label: 'Project Brief' },
            { id: 'section-checklist', label: 'Checklist' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => scrollToId(tab.id)}
              className="rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#526478] hover:border-[#2457E6]/45 hover:text-[#2457E6] transition-colors whitespace-nowrap shrink-0"
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Version History Panel */}
        {versions.length > 0 && onRestoreVersion && (
          <VersionHistoryPanel
            versions={versions}
            currentVersion={versionNumber}
            onRestoreVersion={onRestoreVersion}
          />
        )}

        {/* Collapsible Original Request Preview with live evidence highlight */}
        <div
          id="original-request-panel"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E6EC] overflow-hidden shadow-[0_8px_22px_-16px_rgba(38,54,74,0.12)]"
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#F8F7F2]/85 border-b border-[#E8E6DC]">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-bold text-[#26364A]">Original client request</span>
              {highlighted.phrase && (
                <button
                  type="button"
                  onClick={() => setHighlighted({ phrase: null, tone: null })}
                  className="inline-flex items-center gap-1 rounded-md bg-white border border-[#D8DEE7] px-2 py-0.5 text-[11.5px] font-medium text-[#526478] hover:text-[#26364A]"
                >
                  Clear highlight
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setRequestOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2457E6]"
            >
              {requestOpen ? 'Hide' : 'Show'}
              {requestOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
          {requestOpen && (
            <div className="px-5 py-4 text-[14.5px] leading-[1.78] text-[#26364A]">
              “{renderHighlightedRequest(result.source_request, highlighted.phrase, highlighted.tone)}”
            </div>
          )}
        </div>
      </div>

      {/* Overview */}
      <div className="no-print">
        <ProjectOverview
          overview={result.project_overview}
          onJumpToBucket={handleJumpToBucket}
        />
      </div>

      {/* Requirements Classification */}
      <div id="requirements-section" className="no-print space-y-8 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E6EC] pb-5">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white border border-[#E2E6EC] p-1 w-fit">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'confirmed', label: `Confirmed (${result.confirmed_requirements.length})` },
                { id: 'unclear', label: `Unclear (${result.unclear_requirements.length})` },
                { id: 'missing', label: `Missing (${result.missing_requirements.length})` },
              ] as { id: BucketFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBucketFilter(opt.id)}
                className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all whitespace-nowrap tabular-nums ${
                  bucketFilter === opt.id
                    ? 'bg-[#2457E6] text-white'
                    : 'text-[#526478] hover:text-[#26364A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-[270px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter requirements..."
              aria-label="Filter requirements"
              className="w-full h-10 rounded-xl border border-[#D8DEE7] bg-white pl-10 pr-4 text-[13.5px] text-[#26364A] placeholder:text-[#8A98A9] focus:border-[#2457E6] focus:outline-none"
            />
          </div>
        </div>

        {(bucketFilter === 'all' || bucketFilter === 'confirmed') && (
          <ConfirmedRequirements
            items={filteredConfirmed}
            highlightedPhrase={highlighted.phrase}
            onHighlightEvidence={handleHighlightEvidence}
          />
        )}

        {(bucketFilter === 'all' || bucketFilter === 'unclear') && (
          <UnclearRequirements
            items={filteredUnclear}
            highlightedPhrase={highlighted.phrase}
            onHighlightEvidence={handleHighlightEvidence}
          />
        )}

        {(bucketFilter === 'all' || bucketFilter === 'missing') && (
          <MissingRequirements items={filteredMissing} />
        )}
      </div>

      {/* Ambiguity Detection */}
      <div className="no-print scroll-mt-24">
        <AmbiguitySection
          items={result.ambiguities}
          onHighlightEvidence={handleHighlightEvidence}
        />
      </div>

      {/* Clarification Questions & Client Responses */}
      <div className="no-print scroll-mt-24">
        <ClarificationQuestions
          questions={result.clarification_questions}
          responses={clarificationResponses}
          onUpsertResponse={onUpsertClarificationResponse}
          onApplyConfirmedToBrief={onApplyConfirmedToBrief}
        />
      </div>

      {/* Editable Project Brief (printable) */}
      <div className="scroll-mt-24">
        <EditableProjectBrief
          title={result.project_overview.title}
          brief={editedBrief}
          originalBrief={result.project_brief}
          onChange={onUpdateBrief}
          onReset={onResetBrief}
        />
      </div>

      {/* Deliverables Checklist */}
      <div className="no-print scroll-mt-24">
        <DeliverablesChecklist items={checklist} onChange={onUpdateChecklist} />
      </div>

      {/* Finalise Brief Modal */}
      {onFinaliseBrief && (
        <FinaliseBriefModal
          open={finaliseOpen}
          onClose={() => setFinaliseOpen(false)}
          result={result}
          editedBrief={editedBrief}
          clarificationResponses={clarificationResponses}
          existingFinalised={finalisedBrief}
          onConfirmFinalise={onFinaliseBrief}
        />
      )}
    </motion.div>
  );
}
