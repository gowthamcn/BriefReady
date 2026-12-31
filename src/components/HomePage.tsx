import { ArrowRight, Link2, Layers, MessageSquareText, FileEdit } from 'lucide-react';
import { AppRoute } from '../types/brief';
import { HeroSection } from './HeroSection';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

const OVERVIEW_CARDS: {
  title: string;
  description: string;
  accent: string;
  iconBg: string;
  icon: typeof Link2;
  route: AppRoute;
  ctaLabel: string;
}[] = [
  {
    title: 'Evidence-Linked Requirements',
    description: 'Every confirmed or unclear item links directly to the exact phrase in the client request.',
    accent: 'text-[#2457E6]',
    iconBg: 'bg-[#EAF2FE] border-[#CFE0FA]',
    icon: Link2,
    route: 'features',
    ctaLabel: 'Explore Features',
  },
  {
    title: 'Smart Classification',
    description: 'Keep Confirmed, Unclear, and Missing items clearly separated so assumptions stay visible.',
    accent: 'text-[#1E6B4F]',
    iconBg: 'bg-[#EBF7F1] border-[#A8DFC8]',
    icon: Layers,
    route: 'features',
    ctaLabel: 'See Classification',
  },
  {
    title: 'Clarification Questions',
    description: 'Turn vague wording into prioritised, copy-ready questions before development starts.',
    accent: 'text-[#8A4A00]',
    iconBg: 'bg-[#FFF5E8] border-[#FFD5A3]',
    icon: MessageSquareText,
    route: 'how-it-works',
    ctaLabel: 'How It Works',
  },
  {
    title: 'Editable Project Briefs',
    description: 'Refine sections directly, print clean briefs, and track deliverables honestly.',
    accent: 'text-[#2457E6]',
    iconBg: 'bg-[#FEF6DA] border-[#F2E0A2]',
    icon: FileEdit,
    route: 'workspace',
    ctaLabel: 'Open Workspace',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div>
      <HeroSection
        onCreateFirstBrief={() => onNavigate('workspace')}
        onSeeHowItWorks={() => onNavigate('how-it-works')}
      />

      {/* Concise Product Overview Grid linking to dedicated pages */}
      <section className="border-t border-[#E2E6EC] bg-[#FFFFFF] py-14 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-[13px] font-semibold text-[#2457E6]">Why BriefReady</p>
              <h2
                className="mt-1.5 text-[clamp(1.65rem,2.6vw,2.2rem)] font-bold tracking-[-0.025em] text-[#26364A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Everything you need to clarify scope before coding begins.
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('features')}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2457E6] hover:text-[#1B44BB] transition-colors whitespace-nowrap self-start md:self-auto"
            >
              View all features
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {OVERVIEW_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onNavigate(card.route)}
                  className="group flex flex-col justify-between rounded-2xl bg-[#F8F7F2] border border-[#E2E6EC] p-5 text-left hover:bg-white hover:border-[#BFD3FA] hover:shadow-[0_14px_28px_-18px_rgba(36,87,230,0.2)] transition-all"
                >
                  <div>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${card.iconBg} ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-[16px] font-bold text-[#26364A] leading-snug">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#526478]">
                      {card.description}
                    </p>
                  </div>

                  <span
                    className={`mt-5 inline-flex items-center gap-1 text-[13px] font-semibold ${card.accent}`}
                  >
                    {card.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
