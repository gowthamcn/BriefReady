import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, RotateCcw, FileText, Lightbulb, AlertCircle } from 'lucide-react';

interface RequestInputProps {
  initialValue: string;
  analysisError?: string | null;
  onSubmitAnalysis: (requestText: string) => void;
}

const MIN_LENGTH = 25;
const MAX_LENGTH = 10000;

export function RequestInput({
  initialValue,
  analysisError,
  onSubmitAnalysis,
}: RequestInputProps) {
  const prefersReducedMotion = useReducedMotion();
  const [text, setText] = useState(initialValue);
  const [error, setError] = useState('');

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const isNearLimit = charCount >= 9000;
  const isOverLimit = charCount > MAX_LENGTH;

  const handleClear = () => {
    setText('');
    setError('');
  };

  const handleAnalyse = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please paste a client project request before running analysis.');
      return;
    }
    if (trimmed.length < MIN_LENGTH) {
      setError(`Please enter at least ${MIN_LENGTH} characters so there is enough context to analyse.`);
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setError(`Please shorten the request to ${MAX_LENGTH.toLocaleString()} characters or fewer.`);
      return;
    }
    setError('');
    onSubmitAnalysis(trimmed);
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-[1140px] px-5 sm:px-8 py-10 sm:py-14"
    >
      <div className="max-w-2xl">
        <p className="text-[13px] font-semibold text-[#2457E6]">Workspace</p>
        <h1
          className="mt-2 text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold tracking-[-0.025em] leading-[1.12] text-[#26364A]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Create a New Project Brief
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#526478]">
          Paste your client’s original request. BriefReady analyses it to identify confirmed, unclear, and missing requirements.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <div className="rounded-[26px] bg-[#FFFFFF] border border-[#E2E6EC] p-5 sm:p-7 shadow-[0_18px_40px_-24px_rgba(38,54,74,0.16)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <label
                htmlFor="client-request-input"
                className="flex items-center gap-2 text-[14px] font-bold text-[#26364A]"
              >
                <FileText className="h-4 w-4 text-[#2457E6]" />
                Client project request
              </label>

              <button
                type="button"
                onClick={handleClear}
                disabled={!text}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-white px-3 text-[13px] font-medium text-[#526478] hover:text-[#26364A] hover:bg-[#F8F7F2] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <textarea
              id="client-request-input"
              value={text}
              maxLength={MAX_LENGTH}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              rows={9}
              placeholder="Paste your client's original project request here..."
              className={`w-full min-h-[240px] resize-y rounded-2xl border bg-[#F8F7F2]/65 p-5 text-[15px] leading-[1.65] text-[#26364A] placeholder:text-[#7D8C9E] focus:bg-white focus:outline-none transition-colors ${
                error || isOverLimit
                  ? 'border-[#D97706] focus:border-[#D97706]'
                  : 'border-[#DCE2EB] focus:border-[#2457E6]'
              }`}
            />

            {(error || analysisError) && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-4 py-3 text-[13px] font-medium text-[#8A4A00]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error || analysisError}</span>
              </div>
            )}

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EEF2F6] pt-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#526478] tabular-nums">
                <span className={isNearLimit ? 'text-[#8A4A00] font-semibold' : ''}>
                  <strong className={isNearLimit ? 'font-bold text-[#8A4A00]' : 'font-semibold text-[#26364A]'}>
                    {charCount.toLocaleString()}
                  </strong>{' '}
                  / {MAX_LENGTH.toLocaleString()} characters
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span>
                  <strong className="font-semibold text-[#26364A]">{wordCount}</strong> words
                </span>
                {text.trim().length > 0 && text.trim().length < MIN_LENGTH && (
                  <>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span className="text-[#8A4A00]">
                      Add {MIN_LENGTH - text.trim().length} more chars
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleAnalyse}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-7 text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Analyse Requirements
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-[24px] bg-[#FEF6DA] border border-[#F2E0A2] p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#8A4A00]">
              <Lightbulb className="h-4 w-4 shrink-0" />
              <h2 className="text-[14px] font-bold">Tips for cleaner results</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[#26364A]">
              <li>• Paste the client’s message word-for-word so evidence phrases stay exact.</li>
              <li>• Keep vague phrases untouched so ambiguities can be flagged clearly.</li>
              <li>• Include emails, bullet notes, or discovery call snippets in one block.</li>
            </ul>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
