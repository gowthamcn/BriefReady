import { useState } from 'react';
import { Copy, Check, Printer, RotateCcw, FileText } from 'lucide-react';
import { ProjectBriefSections } from '../types/brief';

interface EditableProjectBriefProps {
  title: string;
  brief: ProjectBriefSections;
  originalBrief: ProjectBriefSections;
  onChange: (updated: ProjectBriefSections) => void;
  onReset: () => void;
}

const SECTION_META: { key: keyof ProjectBriefSections; label: string; hint: string }[] = [
  { key: 'project_overview', label: 'Project Overview', hint: 'Concise summary of the project and open decisions.' },
  { key: 'project_objectives', label: 'Project Objectives', hint: 'Outcomes the project aims to support.' },
  { key: 'confirmed_scope', label: 'Confirmed Scope', hint: 'Items explicitly supported by client phrasing.' },
  { key: 'unresolved_requirements', label: 'Unresolved Requirements', hint: 'Keep uncertain items marked "To be confirmed".' },
  { key: 'deliverables', label: 'Deliverables', hint: 'Tangible outputs planned for handoff.' },
  { key: 'constraints_and_dependencies', label: 'Constraints and Dependencies', hint: 'Assets, accounts, or technical choices needed.' },
  { key: 'timeline', label: 'Timeline', hint: 'Target launch window and key milestones.' },
];

export function EditableProjectBrief({
  title,
  brief,
  originalBrief,
  onChange,
  onReset,
}: EditableProjectBriefProps) {
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const hasChanges = SECTION_META.some((s) => brief[s.key] !== originalBrief[s.key]);

  const formatBriefForCopy = () => {
    const lines = [
      `PROJECT BRIEF: ${title}`,
      'Generated with BriefReady',
      '',
      ...SECTION_META.flatMap((sec) => [sec.label.toUpperCase(), brief[sec.key], '']),
    ];
    return lines.join('\n').trim();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatBriefForCopy());
    } catch {
      // Ignore clipboard failure
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      id="section-brief"
      className="print-only-brief rounded-[28px] bg-white border border-[#E2E6EC] p-6 sm:p-10 shadow-[0_24px_50px_-28px_rgba(38,54,74,0.18)]"
    >
      {/* Document toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E2E6EC] pb-6 no-print">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2457E6] text-white shadow-[0_8px_18px_-8px_rgba(36,87,230,0.6)]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-[#526478]">
              Editable document
              {hasChanges && (
                <>
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#2457E6]">Edited in current session</span>
                </>
              )}
            </p>
            <h3 className="text-[22px] font-bold tracking-[-0.02em] text-[#26364A]">
              Project Brief Draft
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2457E6] px-4 text-[13px] font-semibold text-white hover:bg-[#1B44BB] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Brief Copied' : 'Copy Brief'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13px] font-semibold text-[#26364A] hover:border-[#2457E6]/40 hover:text-[#2457E6] transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print Brief
          </button>

          {confirmingReset ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-2.5 py-1">
              <span className="text-[12px] font-semibold text-[#8A4A00]">Reset edits?</span>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmingReset(false);
                }}
                className="rounded-lg bg-[#8A4A00] px-2.5 py-1 text-[12px] font-semibold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-lg px-2 py-1 text-[12px] font-medium text-[#526478] hover:text-[#26364A]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              disabled={!hasChanges}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-[#F8F7F2] px-3.5 text-[13px] font-semibold text-[#526478] hover:text-[#26364A] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Edits
            </button>
          )}
        </div>
      </div>

      {/* Print-only document header */}
      <div className="hidden print:block border-b border-[#26364A] pb-4 mb-6">
        <p className="text-[12px] font-semibold text-[#526478]">BriefReady Project Brief</p>
        <h2 className="text-[26px] font-bold text-[#26364A]">{title}</h2>
      </div>

      {/* Stationery sections */}
      <div className="mt-7 space-y-6">
        {SECTION_META.map((sec, idx) => (
          <div key={sec.key} className="print-section space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor={`brief-section-${sec.key}`}
                className="flex items-center gap-2.5 text-[15px] font-bold text-[#26364A]"
              >
                <span className="font-mono text-[12px] font-medium text-[#2457E6] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {sec.label}
              </label>
              <span className="text-[12px] text-[#66788D] no-print">{sec.hint}</span>
            </div>

            <textarea
              id={`brief-section-${sec.key}`}
              value={brief[sec.key]}
              onChange={(e) =>
                onChange({
                  ...brief,
                  [sec.key]: e.target.value,
                })
              }
              rows={Math.max(3, brief[sec.key].split('\n').length + 1)}
              className="w-full resize-y rounded-xl border border-[#E2E6EC] bg-[#F8F7F2]/60 px-4 py-3 text-[14.5px] leading-[1.68] text-[#26364A] focus:border-[#2457E6] focus:bg-white focus:outline-none transition-colors print:border-none print:bg-white print:p-0"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
