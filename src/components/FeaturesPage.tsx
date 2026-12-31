import { ArrowRight } from 'lucide-react';
import { AppRoute } from '../types/brief';
import { FeatureSection } from './FeatureSection';

interface FeaturesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function FeaturesPage({ onNavigate }: FeaturesPageProps) {
  return (
    <div>
      {/* Focused page header */}
      <section className="paper-grid border-b border-[#E2E6EC] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold text-[#2457E6]">Features</p>
            <h1
              className="mt-2 text-[clamp(2rem,3.6vw,3rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Evidence-linked tools that turn ambiguity into agreed scope.
            </h1>
            <p className="mt-3 text-[16px] sm:text-[17px] leading-[1.65] text-[#526478]">
              Explore how BriefReady connects every requirement, question, and checklist item directly to the original client message.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-6 text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] transition-all whitespace-nowrap self-start lg:self-auto"
          >
            Try It in Workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <FeatureSection />

      {/* Bottom CTA band */}
      <section className="bg-[#F8F7F2] py-14 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-[26px] bg-white border border-[#E2E6EC] p-7 sm:p-10 shadow-[0_18px_40px_-24px_rgba(38,54,74,0.14)]">
          <div>
            <h2 className="text-[22px] sm:text-[26px] font-bold text-[#26364A]">
              Ready to clarify a client request?
            </h2>
            <p className="mt-1.5 text-[15px] text-[#526478]">
              Open the Workspace to turn vague client requests into clear, structured briefs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-6 text-[15px] font-semibold text-white hover:bg-[#1B44BB] transition-colors whitespace-nowrap shrink-0"
          >
            Open Workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
