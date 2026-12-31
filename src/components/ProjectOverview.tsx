import { CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';
import { ProjectOverviewData } from '../types/brief';

interface ProjectOverviewProps {
  overview: ProjectOverviewData;
  onJumpToBucket: (bucket: 'confirmed' | 'unclear' | 'missing') => void;
}

export function ProjectOverview({ overview, onJumpToBucket }: ProjectOverviewProps) {
  return (
    <section
      id="section-overview"
      className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.14)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-[12px] font-semibold text-[#526478]">
            Project overview
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            Evidence-linked summary
          </p>
          <h2
            className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.02em] leading-[1.18] text-[#26364A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {overview.title}
          </h2>
          <p className="text-[15px] leading-[1.68] text-[#526478]">
            {overview.summary}
          </p>

          <div className="pt-2 text-[13px] text-[#526478]">
            <span className="font-semibold text-[#26364A]">Project type: </span>
            {overview.project_type ? (
              <span>{overview.project_type}</span>
            ) : (
              <span>Not clearly specified in the request</span>
            )}
            {overview.project_type_note && (
              <span className="block mt-0.5 text-[12px] text-[#66788D]">
                {overview.project_type_note}
              </span>
            )}
          </div>
        </div>

        {/* Clean 3-column count summary buttons (no thick left borders, interactive jump links) */}
        <div className="lg:col-span-5 grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onJumpToBucket('confirmed')}
            className="flex flex-col items-start justify-between rounded-2xl bg-[#EBF7F1] border border-[#A8DFC8] p-4 text-left hover:shadow-[0_10px_20px_-14px_rgba(30,107,79,0.35)] transition-all"
          >
            <CheckCircle2 className="h-5 w-5 text-[#1E6B4F]" />
            <div className="mt-4">
              <p className="font-mono text-[28px] font-medium leading-none text-[#1E6B4F] tabular-nums">
                {overview.counts.confirmed}
              </p>
              <p className="mt-1.5 text-[12px] font-semibold text-[#1E6B4F]">Confirmed</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onJumpToBucket('unclear')}
            className="flex flex-col items-start justify-between rounded-2xl bg-[#FFF5E8] border border-[#FFB45C] p-4 text-left hover:shadow-[0_10px_20px_-14px_rgba(184,98,0,0.3)] transition-all"
          >
            <AlertCircle className="h-5 w-5 text-[#8A4A00]" />
            <div className="mt-4">
              <p className="font-mono text-[28px] font-medium leading-none text-[#8A4A00] tabular-nums">
                {overview.counts.unclear}
              </p>
              <p className="mt-1.5 text-[12px] font-semibold text-[#8A4A00]">Unclear</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onJumpToBucket('missing')}
            className="flex flex-col items-start justify-between rounded-2xl bg-[#EAF2FE] border border-[#BFD5FA] p-4 text-left hover:shadow-[0_10px_20px_-14px_rgba(36,87,230,0.28)] transition-all"
          >
            <HelpCircle className="h-5 w-5 text-[#1B44BB]" />
            <div className="mt-4">
              <p className="font-mono text-[28px] font-medium leading-none text-[#1B44BB] tabular-nums">
                {overview.counts.missing}
              </p>
              <p className="mt-1.5 text-[12px] font-semibold text-[#1B44BB]">Missing</p>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
