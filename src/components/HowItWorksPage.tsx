import { ArrowRight, Check, AlertCircle } from 'lucide-react';
import { AppRoute } from '../types/brief';
import { HowItWorks } from './HowItWorks';

interface HowItWorksPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <div>
      {/* Focused page header */}
      <section className="paper-grid border-b border-[#E2E6EC] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold text-[#2457E6]">How It Works</p>
            <h1
              className="mt-2 text-[clamp(2rem,3.6vw,3rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Three practical steps from vague message to aligned brief.
            </h1>
            <p className="mt-3 text-[16px] sm:text-[17px] leading-[1.65] text-[#526478]">
              Designed so freelancers, project coordinators, and non-technical clients can agree on scope without guesswork.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-6 text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] transition-all whitespace-nowrap self-start lg:self-auto"
          >
            Start Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <HowItWorks />

      {/* Practical before / after comparison */}
      <section className="border-t border-[#E2E6EC] bg-white py-14 sm:py-18">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="max-w-xl">
            <p className="text-[13px] font-semibold text-[#2457E6]">Why structure matters</p>
            <h2
              className="mt-1.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Stop treating assumptions as agreed requirements.
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[24px] bg-[#FFF5E8] border border-[#FFD5A3] p-6 sm:p-7">
              <div className="flex items-center gap-2 text-[#8A4A00] font-bold text-[15px]">
                <AlertCircle className="h-5 w-5" />
                Unstructured handoff
              </div>
              <ul className="mt-4 space-y-2.5 text-[14.5px] leading-relaxed text-[#26364A]">
                <li>• Subjective words like “modern” or “smooth” go unquestioned until review.</li>
                <li>• Missing payment, hosting, or deadline details surface mid-build.</li>
                <li>• Client expectations and builder estimates drift apart quietly.</li>
              </ul>
            </div>

            <div className="rounded-[24px] bg-[#EBF7F1] border border-[#A8DFC8] p-6 sm:p-7">
              <div className="flex items-center gap-2 text-[#1E6B4F] font-bold text-[15px]">
                <Check className="h-5 w-5 stroke-[2.8]" />
                With BriefReady
              </div>
              <ul className="mt-4 space-y-2.5 text-[14.5px] leading-relaxed text-[#26364A]">
                <li>• Every confirmed or unclear requirement links back to an exact quote.</li>
                <li>• Missing details appear separately with zero fabricated evidence.</li>
                <li>• Unresolved items stay clearly marked “To be confirmed” in your brief.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
