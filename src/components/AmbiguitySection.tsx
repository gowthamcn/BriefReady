import { useState } from 'react';
import { Copy, Check, Link2 } from 'lucide-react';
import { AmbiguityItem } from '../types/brief';

interface AmbiguitySectionProps {
  items: AmbiguityItem[];
  onHighlightEvidence: (phrase: string, tone: 'orange') => void;
}

export function AmbiguitySection({ items, onHighlightEvidence }: AmbiguitySectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  if (items.length === 0) return null;

  return (
    <section
      id="section-ambiguities"
      className="rounded-[26px] bg-[#FFF5E8]/65 border border-[#FFD5A3] p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold text-[#8A4A00]">Ambiguity detection</p>
          <h3 className="mt-1 text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#26364A]">
            Phrases that need clearer definition
          </h3>
          <p className="mt-1 text-[14px] text-[#526478]">
            Resolve these phrases early to prevent scope drift and design revisions.
          </p>
        </div>
        <span className="font-mono text-[13px] font-medium text-[#8A4A00] tabular-nums">
          {items.length} flagged
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl bg-white border border-[#F0D3AE] p-5 shadow-[0_8px_20px_-16px_rgba(184,98,0,0.22)]"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="font-semibold text-[#8A4A00]">{item.impact_area}</span>
                <button
                  type="button"
                  onClick={() => onHighlightEvidence(item.original_phrase, 'orange')}
                  className="inline-flex items-center gap-1 font-semibold text-[#2457E6] hover:underline"
                >
                  <Link2 className="h-3 w-3" />
                  Locate phrase
                </button>
              </div>

              <p className="mt-3 text-[12px] font-medium text-[#66788D]">Original phrase</p>
              <p className="mt-0.5 text-[16px] font-bold text-[#26364A]">
                “{item.original_phrase}”
              </p>

              <p className="mt-3 text-[13.5px] leading-relaxed text-[#526478]">
                <strong className="font-semibold text-[#26364A]">Issue: </strong>
                {item.issue}
              </p>
            </div>

            <div className="mt-4 flex items-start justify-between gap-3 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#8A4A00] mb-0.5">
                  Suggested clarification
                </p>
                <p className="text-[13px] leading-snug text-[#26364A]">
                  “{item.suggested_clarification}”
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.id, item.suggested_clarification)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[#526478] hover:text-[#2457E6] hover:border-[#2457E6] transition-colors"
                aria-label="Copy suggested clarification"
              >
                {copiedId === item.id ? (
                  <Check className="h-3.5 w-3.5 text-[#1E6B4F]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
