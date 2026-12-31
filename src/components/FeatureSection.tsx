import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, AlertCircle, HelpCircle, Link2, SquareCheckBig, FileEdit } from 'lucide-react';

const EVIDENCE_DEMO_ITEMS = [
  {
    id: 'browse',
    phrase: 'Customers should be able to browse products',
    status: 'Confirmed',
    tone: 'mint' as const,
    explanation: 'Directly supports building a product listing and browsing catalog.',
  },
  {
    id: 'modern',
    phrase: 'modern e-commerce website',
    status: 'Unclear',
    tone: 'orange' as const,
    explanation: 'Design direction is subjective. Ask for visual references before mockups.',
  },
  {
    id: 'soon',
    phrase: 'launched as soon as possible',
    status: 'Unclear',
    tone: 'orange' as const,
    explanation: 'No target calendar date given. Clarify timeline expectations first.',
  },
];

const QUESTION_DEMO = [
  {
    priority: 'High' as const,
    question: 'What payment methods should customers be able to use?',
    note: 'Payments · Missing detail',
  },
  {
    priority: 'High' as const,
    question: 'Should customers create accounts before purchasing?',
    note: 'Checkout · Unclear scope',
  },
  {
    priority: 'Medium' as const,
    question: 'Do you have a preferred design reference or brand palette?',
    note: 'Design · Ambiguous phrase',
  },
];

export function FeatureSection() {
  const prefersReducedMotion = useReducedMotion();
  const [activePhraseId, setActivePhraseId] = useState<string>('modern');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [miniChecklist, setMiniChecklist] = useState([
    { id: 'm1', label: 'Responsive phone storefront layout', done: true, confirmed: true },
    { id: 'm2', label: 'Product browsing catalog pages', done: false, confirmed: true },
    { id: 'm3', label: 'Payment gateway choice', done: false, confirmed: false },
  ]);

  const activeEvidence =
    EVIDENCE_DEMO_ITEMS.find((i) => i.id === activePhraseId) ?? EVIDENCE_DEMO_ITEMS[0];

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1600);
  };

  return (
    <section id="features" className="py-20 sm:py-24 lg:py-28 bg-[#FFFFFF] border-y border-[#E2E6EC]">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold text-[#2457E6]">Core Capabilities</p>
            <h2
              className="mt-2 text-[clamp(1.9rem,3vw,2.65rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#26364A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Clarity anchored in exact client words, never guesswork.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-[#526478]">
            Four connected workflows designed so non-technical clients and delivery teams agree on scope before writing code.
          </p>
        </div>

        {/* Asymmetric editorial grid (2+1 and 1+2 composition — not cloned boxes) */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Feature 1 — Evidence-Linked Requirements (Wide 7-col spotlight) */}
          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 flex flex-col justify-between rounded-[26px] bg-[#F8F7F2] border border-[#E2E6EC] p-6 sm:p-8"
          >
            <div>
              <div className="flex items-center gap-2.5 text-[#2457E6]">
                <Link2 className="h-5 w-5" />
                <span className="text-[13px] font-semibold">01. Evidence-Linked Requirements</span>
              </div>
              <h3 className="mt-3 text-[24px] font-bold text-[#26364A] tracking-[-0.02em]">
                Every requirement points straight back to the client’s exact phrase.
              </h3>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#526478]">
                Click any highlighted phrase below to inspect how BriefReady pairs original wording with requirement guidance.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              <div className="md:col-span-7 rounded-2xl bg-white border border-[#E2E6EC] p-5 text-[14px] leading-[1.85] text-[#26364A]">
                <p className="mb-2 text-[11px] font-semibold text-[#66788D]">
                  Illustrative example quote
                </p>
                “I need a{' '}
                <button
                  type="button"
                  onClick={() => setActivePhraseId('modern')}
                  className={`rounded-md px-1.5 py-0.5 text-left font-medium transition-all ${
                    activePhraseId === 'modern'
                      ? 'bg-[#FFB45C]/45 text-[#26364A] ring-2 ring-[#FFB45C]'
                      : 'bg-[#FFF5E8] text-[#8A4A00] hover:bg-[#FFB45C]/30'
                  }`}
                >
                  modern e-commerce website
                </button>{' '}
                for my clothing business.{' '}
                <button
                  type="button"
                  onClick={() => setActivePhraseId('browse')}
                  className={`rounded-md px-1.5 py-0.5 text-left font-medium transition-all ${
                    activePhraseId === 'browse'
                      ? 'bg-[#A8DFC8]/70 text-[#1E6B4F] ring-2 ring-[#1E6B4F]/40'
                      : 'bg-[#EBF7F1] text-[#1E6B4F] hover:bg-[#A8DFC8]/45'
                  }`}
                >
                  Customers should be able to browse products
                </button>{' '}
                and purchase online. I want it{' '}
                <button
                  type="button"
                  onClick={() => setActivePhraseId('soon')}
                  className={`rounded-md px-1.5 py-0.5 text-left font-medium transition-all ${
                    activePhraseId === 'soon'
                      ? 'bg-[#FFB45C]/45 text-[#26364A] ring-2 ring-[#FFB45C]'
                      : 'bg-[#FFF5E8] text-[#8A4A00] hover:bg-[#FFB45C]/30'
                  }`}
                >
                  launched as soon as possible
                </button>
                .”
              </div>

              <div
                className={`md:col-span-5 flex flex-col justify-between rounded-2xl border p-4.5 transition-colors ${
                  activeEvidence.tone === 'mint'
                    ? 'bg-[#EBF7F1] border-[#A8DFC8]'
                    : 'bg-[#FFF5E8] border-[#FFB45C]'
                }`}
              >
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[12px] font-bold ${
                      activeEvidence.tone === 'mint' ? 'text-[#1E6B4F]' : 'text-[#8A4A00]'
                    }`}
                  >
                    {activeEvidence.tone === 'mint' ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5" />
                    )}
                    {activeEvidence.status}
                  </span>
                  <p className="mt-2.5 text-[13px] font-semibold text-[#26364A] leading-snug">
                    “{activeEvidence.phrase}”
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#526478]">
                    {activeEvidence.explanation}
                  </p>
                </div>
                <p className="mt-4 text-[11px] font-medium text-[#66788D]">
                  Illustrative example
                </p>
              </div>
            </div>
          </motion.article>

          {/* Feature 2 — Smart Classification (5-col column) */}
          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-5 flex flex-col justify-between rounded-[26px] bg-[#EAF2FE] border border-[#CFE0FA] p-6 sm:p-8"
          >
            <div>
              <p className="text-[13px] font-semibold text-[#2457E6]">02. Smart Classification</p>
              <h3 className="mt-3 text-[24px] font-bold text-[#26364A] tracking-[-0.02em]">
                Three honest requirement buckets.
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#526478]">
                Confirmed facts, unclear wording, and missing details never blur together inside one long paragraph.
              </p>
            </div>

            <div className="mt-7 space-y-3">
              <div className="rounded-2xl bg-white border border-[#A8DFC8] p-4 shadow-[0_8px_18px_-14px_rgba(30,107,79,0.22)]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[14px] font-bold text-[#1E6B4F]">
                    <Check className="h-4 w-4 stroke-[2.5]" /> Confirmed
                  </span>
                  <span className="text-[12px] text-[#526478]">Quoted verbatim</span>
                </div>
                <p className="mt-1.5 text-[13px] text-[#526478]">
                  Backed by explicit wording from the client request.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-[#FFB45C] p-4 shadow-[0_8px_18px_-14px_rgba(184,98,0,0.2)]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[14px] font-bold text-[#8A4A00]">
                    <AlertCircle className="h-4 w-4" /> Unclear
                  </span>
                  <span className="text-[12px] text-[#526478]">Needs context</span>
                </div>
                <p className="mt-1.5 text-[13px] text-[#526478]">
                  Present in the text, yet too subjective or open-ended to estimate.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-[#BFD5FA] p-4 shadow-[0_8px_18px_-14px_rgba(36,87,230,0.2)]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[14px] font-bold text-[#1B44BB]">
                    <HelpCircle className="h-4 w-4" /> Missing
                  </span>
                  <span className="text-[12px] text-[#526478]">No quote fabricated</span>
                </div>
                <p className="mt-1.5 text-[13px] text-[#526478]">
                  Essential information absent from the request, surfaced plainly.
                </p>
              </div>
            </div>
          </motion.article>

          {/* Feature 3 — Intelligent Clarification Questions (5-col) */}
          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 flex flex-col justify-between rounded-[26px] bg-[#FFF5E8] border border-[#FFD5A3] p-6 sm:p-8"
          >
            <div>
              <p className="text-[13px] font-semibold text-[#B86200]">
                03. Intelligent Clarification Questions
              </p>
              <h3 className="mt-3 text-[24px] font-bold text-[#26364A] tracking-[-0.02em]">
                Ask the right questions before development starts.
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#526478]">
                Every ambiguity turns into a prioritised, copy-ready question you can paste straight into your reply email.
              </p>
            </div>

            <div className="mt-7 space-y-2.5">
              {QUESTION_DEMO.map((q, idx) => (
                <div
                  key={q.question}
                  className="flex items-start justify-between gap-3 rounded-2xl bg-white border border-[#F0DCC1] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#526478]">
                      <span className={q.priority === 'High' ? 'text-[#B84A00]' : 'text-[#2457E6]'}>
                        {q.priority} priority
                      </span>
                      <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">·</span>
                      {q.note}
                    </p>
                    <p className="mt-1 text-[13px] font-semibold text-[#26364A] leading-snug">
                      {q.question}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(q.question, idx)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#526478] hover:border-[#2457E6] hover:text-[#2457E6] transition-colors"
                    aria-label="Copy sample question"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3.5 w-3.5 text-[#1E6B4F]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </motion.article>

          {/* Feature 4 — Editable Project Briefs (7-col) */}
          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-7 flex flex-col justify-between rounded-[26px] bg-[#EBF7F1] border border-[#A8DFC8] p-6 sm:p-8"
          >
            <div>
              <div className="flex items-center gap-2 text-[#1E6B4F]">
                <FileEdit className="h-5 w-5" />
                <span className="text-[13px] font-semibold">04. Editable Project Briefs</span>
              </div>
              <h3 className="mt-3 text-[24px] font-bold text-[#26364A] tracking-[-0.02em]">
                Turn analysis into a clean, editable document you can print or share.
              </h3>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#526478]">
                Unresolved items clearly stay marked as “To be confirmed” until both sides agree. Refine sections directly and track deliverables as you go.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 rounded-2xl bg-white border border-[#CFE8DC] p-5 shadow-[0_12px_26px_-18px_rgba(30,107,79,0.25)]">
                <p className="text-[11px] font-semibold text-[#66788D]">Project Brief Preview</p>
                <p className="mt-2 text-[14px] font-bold text-[#26364A]">Confirmed Scope</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#526478]">
                  Customer catalog browsing, online purchasing flow, and responsive layout for phone screens.
                </p>
                <p className="mt-3 text-[14px] font-bold text-[#26364A]">Timeline</p>
                <p className="mt-1 text-[13px] text-[#8A4A00] font-medium">
                  To be confirmed (requested “as soon as possible”)
                </p>
              </div>

              <div className="md:col-span-6 rounded-2xl bg-white border border-[#CFE8DC] p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#26364A]">
                    <SquareCheckBig className="h-4 w-4 text-[#1E6B4F]" />
                    Interactive checklist
                  </span>
                  <span className="font-mono text-[11px] text-[#526478] tabular-nums">
                    {miniChecklist.filter((i) => i.done).length}/{miniChecklist.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {miniChecklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setMiniChecklist((prev) =>
                          prev.map((m) => (m.id === item.id ? { ...m, done: !m.done } : m)),
                        )
                      }
                      className="flex w-full items-start gap-2.5 rounded-xl bg-[#F8F7F2] px-3 py-2.5 text-left hover:bg-[#F0EEE6] transition-colors"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          item.done
                            ? 'bg-[#2457E6] border-[#2457E6] text-white'
                            : 'bg-white border-[#CBD5E1]'
                        }`}
                      >
                        {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[12.5px] font-medium leading-snug ${
                            item.done ? 'line-through text-[#66788D]' : 'text-[#26364A]'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`block text-[11px] mt-0.5 ${
                            item.confirmed ? 'text-[#1E6B4F]' : 'text-[#8A4A00]'
                          }`}
                        >
                          {item.confirmed ? 'Confirmed' : 'To be confirmed'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
