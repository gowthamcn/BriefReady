import { AlertCircle } from 'lucide-react';
import { UnclearRequirement } from '../types/brief';
import { RequirementCard } from './RequirementCard';

interface UnclearRequirementsProps {
  items: UnclearRequirement[];
  highlightedPhrase: string | null;
  onHighlightEvidence: (phrase: string, tone: 'mint' | 'orange') => void;
}

export function UnclearRequirements({
  items,
  highlightedPhrase,
  onHighlightEvidence,
}: UnclearRequirementsProps) {
  return (
    <section id="bucket-unclear" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-bold text-[#8A4A00] flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFB45C]/40 text-[#8A4A00]">
              <AlertCircle className="h-4 w-4 stroke-[2.4]" />
            </span>
            Unclear Requirements
          </h3>
          <p className="mt-1 text-[13.5px] text-[#526478]">
            Mentioned in the request, yet too vague or open-ended to treat as confirmed scope.
          </p>
        </div>
        <span className="font-mono text-[13px] font-medium text-[#8A4A00] tabular-nums">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#FFB45C] bg-[#FFF5E8]/50 p-6 text-[14px] text-[#526478]">
          No unclear requirements matched the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => (
            <RequirementCard
              key={item.id}
              tone="orange"
              statusLabel="Unclear"
              category={item.category}
              title={item.requirement}
              evidencePhrase={item.evidence_phrase}
              isHighlighted={highlightedPhrase === item.evidence_phrase}
              onHighlightEvidence={onHighlightEvidence}
              defaultExpanded={idx < 2}
              icon={<AlertCircle className="h-3.5 w-3.5 stroke-[2.4]" />}
              expandedContent={
                <div className="space-y-2.5">
                  <p>
                    <strong className="font-semibold text-[#26364A]">Why it is unclear: </strong>
                    {item.reason_unclear}
                  </p>
                  <div className="rounded-xl bg-[#F8F7F2] px-3.5 py-2.5 text-[#26364A]">
                    <span className="block text-[11px] font-semibold text-[#8A4A00] mb-0.5">
                      Suggested clarification
                    </span>
                    “{item.suggested_clarification}”
                  </div>
                </div>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
