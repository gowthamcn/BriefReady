import { useEffect, useRef, useState } from 'react';
import {
  FileDown,
  ChevronDown,
  FileText,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  AnalysisResult,
  BriefStatus,
  ClientClarificationResponse,
  DeliverableChecklistItem,
  FinalisedBriefData,
  ProjectBriefSections,
} from '../types/brief';
import { downloadBriefPdf, PdfReportType } from '../utils/pdfReportGenerator';

interface PdfExportMenuProps {
  result: AnalysisResult;
  editedBrief: ProjectBriefSections;
  checklist: DeliverableChecklistItem[];
  clarificationResponses: ClientClarificationResponse[];
  finalisedBrief: FinalisedBriefData | null;
  status: BriefStatus;
  versionNumber: number;
}

export function PdfExportMenu({
  result,
  editedBrief,
  checklist,
  clarificationResponses,
  finalisedBrief,
  status,
  versionNumber,
}: PdfExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [generatingType, setGeneratingType] = useState<PdfReportType | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleExport = (reportType: PdfReportType) => {
    setOpen(false);
    setFeedback(null);
    setGeneratingType(reportType);

    window.setTimeout(() => {
      try {
        const filename = downloadBriefPdf({
          reportType,
          result,
          editedBrief,
          checklist,
          clarificationResponses,
          finalisedBrief,
          status,
          versionNumber,
          generatedAt: new Date().toISOString(),
        });
        setFeedback({
          tone: 'success',
          text: `Downloaded ${filename}`,
        });
        window.setTimeout(() => setFeedback(null), 5000);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to generate PDF report. Please try again.';
        setFeedback({
          tone: 'error',
          text: message,
        });
      } finally {
        setGeneratingType(null);
      }
    }, 30);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={Boolean(generatingType)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-4 sm:px-5 text-[14px] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] disabled:opacity-65 transition-all whitespace-nowrap"
      >
        {generatingType ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating PDF…
          </>
        ) : (
          <>
            <FileDown className="h-4 w-4" />
            Download PDF Report
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-2xl border border-[#DCE2EB] bg-white p-2 shadow-[0_20px_48px_-20px_rgba(38,54,74,0.28)] z-40"
        >
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#66788D]">
            Select Report Type
          </p>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleExport('internal')}
            className="w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#EAF2FE]/70 transition-colors"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FE] text-[#2457E6]">
              <FileText className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold text-[#26364A]">
                Internal Requirement Analysis Report
              </span>
              <span className="mt-0.5 block text-[12px] leading-snug text-[#526478]">
                Full working report with verbatim evidence quotes, ambiguities, missing items, notes, and approval tracking.
              </span>
            </span>
          </button>

          <div className="my-1 border-t border-[#EEF2F6]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => handleExport('client')}
            className="w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#EBF7F1]/80 transition-colors"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF7F1] text-[#1E6B4F]">
              <Users className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold text-[#26364A]">
                Client-Facing Clarification Report
              </span>
              <span className="mt-0.5 block text-[12px] leading-snug text-[#526478]">
                Client-ready summary with confirmed scope, open questions, deliverables, exclusions, and sign-off block.
              </span>
            </span>
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium max-w-[340px] ${
            feedback.tone === 'success'
              ? 'bg-[#EBF7F1] text-[#1E6B4F] border border-[#A8DFC8]'
              : 'bg-[#FFF5E8] text-[#8A4A00] border border-[#FFB45C]'
          }`}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
