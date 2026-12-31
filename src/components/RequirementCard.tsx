import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export type RequirementTone = 'mint' | 'orange' | 'blue';

interface RequirementCardProps {
  tone: RequirementTone;
  statusLabel: string;
  category: string;
  title: string;
  evidencePhrase?: string;
  isHighlighted?: boolean;
  onHighlightEvidence?: (phrase: string, tone: 'mint' | 'orange') => void;
  defaultExpanded?: boolean;
  icon: ReactNode;
  expandedContent: ReactNode;
}

const TONE_STYLES: Record<
  RequirementTone,
  {
    card: string;
    activeRing: string;
    label: string;
    quoteBg: string;
    quoteText: string;
  }
> = {
  mint: {
    card: 'bg-white border-[#A8DFC8]',
    activeRing: 'ring-2 ring-[#1E6B4F]/45 shadow-[0_14px_26px_-18px_rgba(30,107,79,0.4)]',
    label: 'text-[#1E6B4F]',
    quoteBg: 'bg-[#EBF7F1] border-[#A8DFC8]/70',
    quoteText: 'text-[#1E6B4F]',
  },
  orange: {
    card: 'bg-white border-[#FFB45C]',
    activeRing: 'ring-2 ring-[#B86200]/40 shadow-[0_14px_26px_-18px_rgba(184,98,0,0.35)]',
    label: 'text-[#8A4A00]',
    quoteBg: 'bg-[#FFF5E8] border-[#FFB45C]/65',
    quoteText: 'text-[#8A4A00]',
  },
  blue: {
    card: 'bg-white border-[#BFD5FA]',
    activeRing: 'ring-2 ring-[#2457E6]/35',
    label: 'text-[#1B44BB]',
    quoteBg: 'bg-[#EAF2FE] border-[#BFD5FA]',
    quoteText: 'text-[#1B44BB]',
  },
};

export function RequirementCard({
  tone,
  statusLabel,
  category,
  title,
  evidencePhrase,
  isHighlighted,
  onHighlightEvidence,
  defaultExpanded = false,
  icon,
  expandedContent,
}: RequirementCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const styles = TONE_STYLES[tone];

  return (
    <article
      className={`rounded-2xl border p-5 transition-all ${styles.card} ${
        isHighlighted ? styles.activeRing : 'shadow-[0_6px_18px_-14px_rgba(38,54,74,0.12)]'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
            <span className={`inline-flex items-center gap-1.5 font-bold ${styles.label}`}>
              {icon}
              {statusLabel}
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
            <span className="text-[#526478] font-medium">{category}</span>
          </div>

          <h4 className="mt-2 text-[15.5px] font-bold leading-snug text-[#26364A]">
            {title}
          </h4>

          {evidencePhrase && (tone === 'mint' || tone === 'orange') && (
            <div className={`mt-3 rounded-xl border px-3.5 py-2.5 ${styles.quoteBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[#526478]">
                  Evidence from request
                </p>
                {onHighlightEvidence && (
                  <button
                    type="button"
                    onClick={() => onHighlightEvidence(evidencePhrase, tone)}
                    className={`inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline ${styles.quoteText}`}
                  >
                    <Link2 className="h-3 w-3" />
                    Show in request
                  </button>
                )}
              </div>
              <p className="mt-1 text-[13.5px] font-medium text-[#26364A] leading-relaxed">
                “{evidencePhrase}”
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F8F7F2] text-[#526478] hover:text-[#26364A] hover:bg-[#F0EEE6] transition-colors"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse details' : 'Expand details'}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-4 border-t border-[#EEF2F6] pt-4 text-[13.5px] leading-relaxed text-[#526478]">
              {expandedContent}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
