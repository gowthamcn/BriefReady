import { Check } from 'lucide-react';
import { ConfirmedRequirement } from '../types/brief';
import { RequirementCard } from './RequirementCard';

interface ConfirmedRequirementsProps {
  items: ConfirmedRequirement[];
  highlightedPhrase: string | null;
  onHighlightEvidence: (phrase: string, tone: 'mint' | 'orange') => void;
}

export function ConfirmedRequirements({
  items,
  highlightedPhrase,
  onHighlightEvidence,
}: ConfirmedRequirementsProps) {
  return (
    <section id="bucket-confirmed" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-bold text-[#1E6B4F] flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#A8DFC8] text-[#1E6B4F]">
              <Check className="h-4 w-4 stroke-[2.8]" />
            </span>
            Confirmed Requirements
          </h3>
          <p className="mt-1 text-[13.5px] text-[#526478]">
            Directly backed by exact wording from the original client request.
          </p>
        </div>
        <span className="font-mono text-[13px] font-medium text-[#1E6B4F] tabular-nums">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#A8DFC8] bg-[#EBF7F1]/50 p-6 text-[14px] text-[#526478]">
          No confirmed requirements matched the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <RequirementCard
              key={item.id}
              tone="mint"
              statusLabel="Confirmed"
              category={item.category}
              title={item.requirement}
              evidencePhrase={item.evidence_phrase}
              isHighlighted={highlightedPhrase === item.evidence_phrase}
              onHighlightEvidence={onHighlightEvidence}
              icon={<Check className="h-3.5 w-3.5 stroke-[2.8]" />}
              expandedContent={
                <p>
                  <strong className="font-semibold text-[#26364A]">Assessment note: </strong>
                  {item.notes ?? 'Supported explicitly by the quoted phrase in the original client request.'}
                </p>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
