import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, FileText, ShieldCheck, BookOpen } from 'lucide-react';
import { FooterModalTopic } from './Footer';

interface FooterTopicModalProps {
  topic: FooterModalTopic | null;
  onClose: () => void;
}

const TOPIC_COPY: Record<
  FooterModalTopic,
  { title: string; subtitle: string; body: string; icon: typeof FileText }
> = {
  documentation: {
    title: 'Documentation',
    subtitle: 'Product guides and resources',
    body: 'Guides covering requirement analysis, evidence-linked briefs, clarification questions, and account management will be published here.',
    icon: BookOpen,
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'BriefReady privacy information',
    body: 'Our complete Privacy Policy will be published here prior to launch. For privacy questions, please contact our support team through Help & Support.',
    icon: ShieldCheck,
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'BriefReady terms information',
    body: 'Our complete Terms of Service will be published here prior to launch. For questions about using BriefReady, please reach out through Help & Support.',
    icon: FileText,
  },
};

export function FooterTopicModal({ topic, onClose }: FooterTopicModalProps) {
  useEffect(() => {
    if (!topic) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [topic, onClose]);

  const content = topic ? TOPIC_COPY[topic] : null;
  const Icon = content?.icon ?? FileText;

  return (
    <AnimatePresence>
      {topic && content && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-topic-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#26364A]/35 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-[500px] rounded-2xl bg-white border border-[#E2E6EC] p-6 sm:p-7 shadow-[0_28px_60px_-20px_rgba(38,54,74,0.22)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#2457E6]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="footer-topic-title" className="text-[20px] font-bold text-[#26364A]">
                    {content.title}
                  </h2>
                  <p className="text-[12.5px] font-medium text-[#66788D]">{content.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#526478] hover:bg-[#F8F7F2]"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-5 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-4 text-[14px] leading-[1.68] text-[#26364A]">
              {content.body}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#2457E6] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
