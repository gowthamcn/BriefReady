import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Workflow } from 'lucide-react';
import { FloatingDocumentVisual } from './FloatingDocumentVisual';

interface HeroSectionProps {
  onCreateFirstBrief: () => void;
  onSeeHowItWorks: () => void;
}

export function HeroSection({ onCreateFirstBrief, onSeeHowItWorks }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-x-clip paper-grid pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[460px] w-[960px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(36,87,230,0.065),transparent_68%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-8">
          {/* Editorial copy column with staggered entrance */}
          <div className="lg:col-span-6 space-y-6">
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="text-[13px] font-semibold tracking-[0.01em] text-[#2457E6]"
            >
              Evidence-Linked Requirement Intelligence
            </motion.p>

            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="text-[clamp(2.35rem,4.3vw,3.7rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Turn vague ideas into crystal-clear project briefs.
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[540px] text-[17px] sm:text-[18px] leading-[1.65] text-[#526478]"
            >
              Stop guessing what your clients mean. Transform incomplete project requests into structured requirements, smart clarification questions, and actionable project briefs.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2"
            >
              <button
                type="button"
                onClick={onCreateFirstBrief}
                className="inline-flex h-12 sm:h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[#2457E6] px-7 text-[15px] font-semibold text-white shadow-[0_14px_26px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Create Your First Brief
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onSeeHowItWorks}
                className="inline-flex h-12 sm:h-[52px] items-center justify-center gap-2 rounded-xl border border-[#D8DEE7] bg-[#FFFFFF] px-6 text-[15px] font-semibold text-[#26364A] hover:border-[#2457E6]/40 hover:text-[#2457E6] transition-all whitespace-nowrap"
              >
                <Workflow className="h-4 w-4" />
                See How It Works
              </button>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.34 }}
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-[13px] text-[#526478]"
            >
              <span>Built for freelancers &amp; small teams</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span>Assumptions never treated as confirmed scope</span>
            </motion.div>
          </div>

          {/* 3D Floating Document Composition column */}
          <div className="lg:col-span-6">
            <FloatingDocumentVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
