import { useState } from 'react';
import { ChevronDown, ChevronUp, Phone, Mail, Layers, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BriefReadyChatbot } from './BriefReadyChatbot';

const FAQS = [
  {
    q: 'What does “Evidence-Linked Requirement Intelligence” mean?',
    a: 'Every confirmed or unclear requirement points directly to an exact phrase inside the original client request. Missing requirements never display fabricated evidence phrases.',
  },
  {
    q: 'How do I delete and restore a brief?',
    a: 'Deleting a brief from My Briefs performs a soft delete and moves it into Trash inside Settings under Data and Privacy. From there, you can restore it or permanently delete it after confirmation.',
  },
  {
    q: 'Why does the chatbot say it is unavailable?',
    a: 'BriefReady Assistant only shares live responses when the assistant service is available. If it is temporarily unavailable, please contact our support team using the phone number or email above.',
  },
  {
    q: 'How is my account protected?',
    a: 'Sign Up requires your personal details, email verification with a one-time code, and a strong password meeting all five password rules.',
  },
];

export function HelpSupportPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-10 sm:py-14 space-y-10">
      {/* Header (Open Workspace button intentionally removed) */}
      <div className="max-w-2xl">
        <p className="text-[13px] font-semibold text-[#2457E6]">Help &amp; Support</p>
        <h1
          className="mt-1.5 text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold tracking-[-0.025em] text-[#26364A]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          How can we help you?
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-[#526478]">
          Reach our support team directly, ask BriefReady Assistant about using the platform, or browse common answers below.
        </p>
      </div>

      {/* Main Split: Official Contact Card + AI Chatbot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Official Support Contact Card */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-7 shadow-[0_18px_40px_-24px_rgba(38,54,74,0.14)]">
            <p className="text-[12px] font-semibold text-[#2457E6]">Official Support Contact</p>
            <h2 className="mt-1.5 text-[22px] font-bold text-[#26364A]">
              Contact Support
            </h2>
            <p className="mt-2 text-[14.5px] leading-[1.65] text-[#526478]">
              Contact the support team for assistance, technical issues, and application-related queries.
            </p>

            <div className="mt-6 space-y-3.5">
              <a
                href="tel:7022688701"
                className="flex items-center gap-3.5 rounded-2xl border border-[#A8DFC8] bg-[#EBF7F1] p-4 hover:shadow-[0_10px_20px_-14px_rgba(30,107,79,0.3)] transition-all group"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A8DFC8] text-[#1E6B4F]">
                  <Phone className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[12px] font-semibold text-[#1E6B4F]">Phone</span>
                  <span className="block font-mono text-[16px] font-semibold text-[#26364A] group-hover:text-[#1E6B4F] tabular-nums">
                    7022688701
                  </span>
                </div>
              </a>

              <a
                href="mailto:cngowthamkumar@gmail.com"
                className="flex items-center gap-3.5 rounded-2xl border border-[#CFE0FA] bg-[#EAF2FE] p-4 hover:shadow-[0_10px_20px_-14px_rgba(36,87,230,0.3)] transition-all group"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2457E6] text-white">
                  <Mail className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[12px] font-semibold text-[#1B44BB]">Email</span>
                  <span className="block text-[14.5px] font-bold text-[#26364A] group-hover:text-[#2457E6] break-all">
                    cngowthamkumar@gmail.com
                  </span>
                </div>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5">
              <Layers className="h-5 w-5 text-[#2457E6]" />
              <h3 className="mt-2.5 text-[15px] font-bold text-[#26364A]">
                Three Requirement Buckets
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#526478]">
                <span className="font-semibold text-[#1E6B4F]">Confirmed</span> quotes explicit requests,{' '}
                <span className="font-semibold text-[#8A4A00]">Unclear</span> flags vague wording, and{' '}
                <span className="font-semibold text-[#1B44BB]">Missing</span> notes absent details.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5">
              <ShieldCheck className="h-5 w-5 text-[#1E6B4F]" />
              <h3 className="mt-2.5 text-[15px] font-bold text-[#26364A]">Keyboard Shortcut</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#526478]">
                Press <kbd className="font-mono text-[12px] bg-[#EEF2F6] px-1.5 py-0.5 rounded">Esc</kbd> anytime to close the navigation drawer or open dialogs.
              </p>
            </div>
          </div>
        </aside>

        {/* Dedicated AI Support Chatbot Panel */}
        <div className="lg:col-span-7">
          <BriefReadyChatbot />
        </div>
      </div>

      {/* FAQ Accordion */}
      <section className="rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.12)]">
        <h2 className="text-[20px] font-bold text-[#26364A]">Frequently Asked Questions</h2>
        <div className="mt-5 divide-y divide-[#EEF2F6]">
          {FAQS.map((faq, idx) => {
            const open = openIdx === idx;
            return (
              <div key={faq.q} className="py-4 first:pt-2 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 text-left text-[15px] font-bold text-[#26364A] hover:text-[#2457E6] transition-colors"
                >
                  <span>{faq.q}</span>
                  {open ? (
                    <ChevronUp className="h-5 w-5 shrink-0 text-[#526478]" />
                  ) : (
                    <ChevronDown className="h-5 w-5 shrink-0 text-[#526478]" />
                  )}
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-2.5 text-[14px] leading-[1.68] text-[#526478]">
                        {faq.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
