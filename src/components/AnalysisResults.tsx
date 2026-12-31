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
} from 'lucide-react';
import {
  AnalysisResult,
  DeliverableChecklistItem,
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

interface AnalysisResultsProps {
  result: AnalysisResult;
  editedBrief: ProjectBriefSections;
  checklist: DeliverableChecklistItem[];
  onUpdateBrief: (updated: ProjectBriefSections) => void;
  onResetBrief: () => void;
  onUpdateChecklist: (updated: DeliverableChecklistItem[]) => void;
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
  onUpdateBrief,
  onResetBrief,
  onUpdateChecklist,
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

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-[1200px] px-5 sm:px-8 py-9 sm:py-12 space-y-9"
    >
      {/* Results Header */}
      <div className="no-print space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#526478] hover:text-[#2457E6] transition-colors mb-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to My Briefs
            </button>
            <h1
              className="text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold tracking-[-0.025em] leading-[1.12] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Requirement Analysis
            </h1>
          </div>

          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] transition-all whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Start New Analysis
          </button>
        </div>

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
            { id: 'section-questions', label: 'Questions' },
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

      {/* Clarification Questions */}
      <div className="no-print scroll-mt-24">
        <ClarificationQuestions questions={result.clarification_questions} />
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
    </motion.div>
  );
}
