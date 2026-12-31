import { HelpCircle } from 'lucide-react';
import { MissingRequirement } from '../types/brief';
import { RequirementCard } from './RequirementCard';

interface MissingRequirementsProps {
  items: MissingRequirement[];
}

export function MissingRequirements({ items }: MissingRequirementsProps) {
  return (
    <section id="bucket-missing" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-bold text-[#1B44BB] flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCE9FD] text-[#1B44BB]">
              <HelpCircle className="h-4 w-4 stroke-[2.3]" />
            </span>
            Missing Requirements
          </h3>
          <p className="mt-1 text-[13.5px] text-[#526478]">
            Important details absent from the request. No evidence phrases are ever fabricated for missing items.
          </p>
        </div>
        <span className="font-mono text-[13px] font-medium text-[#1B44BB] tabular-nums">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#BFD5FA] bg-[#EAF2FE]/50 p-6 text-[14px] text-[#526478]">
          No missing requirements matched the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => (
            <RequirementCard
              key={item.id}
              tone="blue"
              statusLabel="Missing"
              category={item.category}
              title={item.missing_item}
              defaultExpanded={idx < 2}
              icon={<HelpCircle className="h-3.5 w-3.5 stroke-[2.3]" />}
              expandedContent={
                <div className="space-y-2.5">
                  <p>
                    <strong className="font-semibold text-[#26364A]">Why it matters: </strong>
                    {item.why_it_matters}
                  </p>
                  <div className="rounded-xl bg-[#EAF2FE]/70 px-3.5 py-2.5 text-[#26364A]">
                    <span className="block text-[11px] font-semibold text-[#1B44BB] mb-0.5">
                      Suggested question to ask
                    </span>
                    “{item.suggested_question}”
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
