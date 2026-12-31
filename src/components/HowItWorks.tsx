import { motion, useReducedMotion } from 'framer-motion';
import { ClipboardPaste, ScanSearch, FileCheck2, Check, AlertCircle, HelpCircle } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Paste Your Request',
    description:
      'Enter the original project request received from your client by email, chat, or discovery notes—without rewriting it first.',
    accentBg: 'bg-[#EAF2FE]',
    accentBorder: 'border-[#CFE0FA]',
    numberColor: 'text-[#2457E6]',
    icon: ClipboardPaste,
    visual: (
      <div className="rounded-xl bg-[#FFFFFF] border border-[#E2E6EC] p-4 shadow-[0_8px_20px_-14px_rgba(38,54,74,0.16)]">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#66788D] mb-2">
          <span>Client message</span>
          <span className="font-mono tabular-nums">302 chars</span>
        </div>
        <p className="text-[12px] leading-relaxed text-[#26364A]">
          “Need a modern clothing website. Customers should browse and buy online. Launch soon.”
        </p>
        <div className="mt-3 h-1.5 w-2/3 rounded-full bg-[#E9EFFF]">
          <div className="h-full w-4/5 rounded-full bg-[#2457E6]" />
        </div>
      </div>
    ),
  },
  {
    number: '02',
    title: 'Analyse Requirements',
    description:
      'Separate what is clearly requested from ambiguous phrases and missing details, with every quote linked straight back to the source.',
    accentBg: 'bg-[#FFF5E8]',
    accentBorder: 'border-[#FFD5A3]',
    numberColor: 'text-[#B86200]',
    icon: ScanSearch,
    visual: (
      <div className="space-y-2 rounded-xl bg-[#FFFFFF] border border-[#E2E6EC] p-3.5 shadow-[0_8px_20px_-14px_rgba(38,54,74,0.16)]">
        <div className="flex items-center justify-between rounded-lg bg-[#EBF7F1] px-2.5 py-1.5 text-[11px] font-semibold text-[#1E6B4F]">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" /> Browse products
          </span>
          <span>Confirmed</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#FFF5E8] px-2.5 py-1.5 text-[11px] font-semibold text-[#8A4A00]">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5" /> “Modern” style
          </span>
          <span>Unclear</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#EAF2FE] px-2.5 py-1.5 text-[11px] font-semibold text-[#1B44BB]">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" /> Payment methods
          </span>
          <span>Missing</span>
        </div>
      </div>
    ),
  },
  {
    number: '03',
    title: 'Generate Your Brief',
    description:
      'Receive an editable project brief, prioritised clarification questions, and a deliverables checklist ready to confirm with your client.',
    accentBg: 'bg-[#EBF7F1]',
    accentBorder: 'border-[#A8DFC8]',
    numberColor: 'text-[#1E6B4F]',
    icon: FileCheck2,
    visual: (
      <div className="rounded-xl bg-[#FFFFFF] border border-[#E2E6EC] p-4 shadow-[0_8px_20px_-14px_rgba(38,54,74,0.16)]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[12px] font-bold text-[#26364A]">Project Brief</span>
          <span className="text-[11px] font-medium text-[#1E6B4F]">Editable</span>
        </div>
        <div className="space-y-1.5 text-[11px] text-[#526478]">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1E6B4F]" />
            <span>Confirmed Scope</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFB45C]" />
            <span>Unresolved — To be confirmed</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2457E6]" />
            <span>Clarification Questions</span>
          </div>
        </div>
      </div>
    ),
  },
];

export function HowItWorks() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="relative py-20 sm:py-24 lg:py-28 bg-[#F8F7F2]">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[13px] font-semibold text-[#2457E6]">How It Works</p>
          <h2
            className="mt-2 text-[clamp(1.9rem,3vw,2.65rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#26364A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            From messy client email to structured brief in three clear steps.
          </h2>
        </div>

        <div className="relative mt-14 grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8">
          {/* Subtle connecting guide line on desktop */}
          <div
            className="pointer-events-none hidden lg:block absolute top-14 left-[18%] right-[18%] h-[2px] border-t-2 border-dashed border-[#D3DCE8]"
            aria-hidden="true"
          />

          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.number}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="relative flex flex-col justify-between rounded-[24px] bg-[#FFFFFF] border border-[#E2E6EC] p-6 sm:p-7 shadow-[0_14px_32px_-20px_rgba(38,54,74,0.12)] hover:-translate-y-1 transition-transform duration-200"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${step.accentBg} border ${step.accentBorder} ${step.numberColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`font-mono text-[22px] font-medium tabular-nums ${step.numberColor}`}
                    >
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-6 text-[21px] font-bold text-[#26364A] tracking-[-0.015em]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.6] text-[#526478]">
                    {step.description}
                  </p>
                </div>

                <div className={`mt-7 rounded-2xl ${step.accentBg} p-4 border ${step.accentBorder}/60`}>
                  {step.visual}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
