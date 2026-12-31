import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ClarificationQuestion, QuestionPriority } from '../types/brief';

interface ClarificationQuestionsProps {
  questions: ClarificationQuestion[];
}

const PRIORITY_STYLES: Record<QuestionPriority, string> = {
  High: 'text-[#9F3A00]',
  Medium: 'text-[#2457E6]',
  Low: 'text-[#526478]',
};

export function ClarificationQuestions({ questions }: ClarificationQuestionsProps) {
  const [filter, setFilter] = useState<'All' | QuestionPriority>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const visible =
    filter === 'All' ? questions : questions.filter((q) => q.priority === filter);

  const copySingle = async (q: ClarificationQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedId(q.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const copyAll = async () => {
    const formatted = visible
      .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1800);
  };

  return (
    <section
      id="section-questions"
      className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.14)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#EEF2F6] pb-5">
        <div>
          <p className="text-[12px] font-semibold text-[#2457E6]">
            Clarification questions
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            Prioritised follow-ups
          </p>
          <h3 className="mt-1 text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#26364A]">
            Questions to ask before development starts
          </h3>
        </div>

        <button
          type="button"
          onClick={copyAll}
          disabled={visible.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2] px-4 text-[13px] font-semibold text-[#26364A] hover:border-[#2457E6]/45 hover:text-[#2457E6] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
        >
          {copiedAll ? (
            <>
              <Check className="h-4 w-4 text-[#1E6B4F]" />
              Copied {visible.length} questions
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy visible list
            </>
          )}
        </button>
      </div>

      {/* Priority segmented filter */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F8F7F2] p-1 w-fit">
        {(['All', 'High', 'Medium', 'Low'] as const).map((level) => {
          const count =
            level === 'All'
              ? questions.length
              : questions.filter((q) => q.priority === level).length;
          return (
            <button
              key={level}
              type="button"
              onClick={() => setFilter(level)}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all whitespace-nowrap tabular-nums ${
                filter === level
                  ? 'bg-white text-[#26364A] shadow-[0_2px_6px_rgba(38,54,74,0.08)]'
                  : 'text-[#526478] hover:text-[#26364A]'
              }`}
            >
              {level} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 text-[14px] text-[#526478]">
          No questions in this priority tier.
        </p>
      ) : (
        <ol className="mt-5 divide-y divide-[#EEF2F6]">
          {visible.map((q, idx) => (
            <li
              key={q.id}
              className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 py-4 first:pt-2 last:pb-1"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FE] font-mono text-[12px] font-medium text-[#2457E6] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px]">
                    <span className={`font-bold ${PRIORITY_STYLES[q.priority]}`}>
                      {q.priority} priority
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="text-[#66788D]">{q.related_to}</span>
                  </div>
                  <p className="mt-1 text-[15px] font-semibold text-[#26364A] leading-snug">
                    {q.question}
                  </p>
                  <p className="mt-1 text-[13px] text-[#526478] leading-relaxed">
                    {q.context}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => copySingle(q)}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-[#E2E6EC] bg-white px-3 text-[12.5px] font-semibold text-[#526478] hover:border-[#2457E6] hover:text-[#2457E6] transition-colors whitespace-nowrap"
                aria-label={`Copy question ${idx + 1}`}
              >
                {copiedId === q.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1E6B4F]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
