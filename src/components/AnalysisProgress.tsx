import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { ANALYSIS_STAGES } from '../services/analysisService';

interface AnalysisProgressProps {
  requestPreview: string;
  isResultReady: boolean;
  onComplete: () => void;
}

export function AnalysisProgress({
  requestPreview,
  isResultReady,
  onComplete,
}: AnalysisProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [minDisplayDone, setMinDisplayDone] = useState(false);

  useEffect(() => {
    const startMs = Date.now();
    const minTimer = window.setTimeout(
      () => setMinDisplayDone(true),
      prefersReducedMotion ? 160 : 600,
    );
    const interval = window.setInterval(() => {
      const secs = Math.floor((Date.now() - startMs) / 1000);
      setElapsedSec(secs);
      // Pace stage progression realistically without ever falsely marking the final stage complete.
      const nextStage = Math.min(
        ANALYSIS_STAGES.length - 1,
        Math.floor(secs / 9),
      );
      setActiveIndex(nextStage);
    }, 500);

    return () => {
      window.clearTimeout(minTimer);
      window.clearInterval(interval);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (minDisplayDone && isResultReady) {
      onComplete();
    }
  }, [minDisplayDone, isResultReady, onComplete]);

  const visualProgressPct = isResultReady
    ? 100
    : Math.min(92, Math.round(14 + (1 - Math.exp(-elapsedSec / 28)) * 78));

  return (
    <div className="mx-auto max-w-[680px] px-5 sm:px-8 py-16 sm:py-24">
      <div className="rounded-[28px] bg-white border border-[#E2E6EC] p-7 sm:p-10 shadow-[0_24px_50px_-24px_rgba(38,54,74,0.18)]">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-semibold text-[#2457E6]">Live Analysis</p>
          <span className="font-mono text-[13px] font-medium text-[#26364A] tabular-nums">
            {isResultReady ? 'Complete' : `${elapsedSec}s elapsed`}
          </span>
        </div>

        <h1
          className="mt-2 text-[26px] sm:text-[30px] font-extrabold tracking-[-0.025em] text-[#26364A]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {isResultReady ? 'Analysis complete' : 'Analysing your project request…'}
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#526478]">
          Deep evidence-linked analysis typically takes 30–65 seconds while Gemini extracts requirements, verifies verbatim quotes, and drafts clarification questions.
        </p>

        {/* Honest indeterminate-capped progress bar (never shows 100% until response arrives) */}
        <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
          <motion.div
            className={`h-full rounded-full transition-colors ${
              isResultReady ? 'bg-[#1E6B4F]' : 'bg-[#2457E6]'
            }`}
            initial={{ width: '12%' }}
            animate={{ width: `${visualProgressPct}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </div>

        {/* Stage list */}
        <ol className="mt-7 space-y-3">
          {ANALYSIS_STAGES.map((stage, idx) => {
            const isDone = isResultReady || idx < activeIndex;
            const isCurrent = !isResultReady && idx === activeIndex;
            return (
              <li
                key={stage.id}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                  isCurrent
                    ? 'bg-[#EAF2FE]/70 border-[#BFD5FA]'
                    : isDone
                      ? 'bg-[#EBF7F1]/70 border-[#A8DFC8]/70'
                      : 'bg-[#F8F7F2] border-transparent opacity-65'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    isDone
                      ? 'bg-[#A8DFC8] text-[#1E6B4F]'
                      : isCurrent
                        ? 'bg-[#2457E6] text-white'
                        : 'bg-[#E2E6EC] text-[#66788D]'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                  ) : isCurrent ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span className="font-mono text-[11px]">{idx + 1}</span>
                  )}
                </span>

                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#26364A]">{stage.label}</p>
                  <p className="mt-0.5 text-[13px] text-[#526478]">{stage.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Snippet preview */}
        <div className="mt-6 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] px-4 py-3">
          <p className="text-[11px] font-semibold text-[#66788D] mb-1">Request being analysed</p>
          <p className="line-clamp-2 text-[13px] text-[#26364A] leading-relaxed">
            “{requestPreview}”
          </p>
        </div>
      </div>
    </div>
  );
}
