import { useRef, type ClipboardEvent } from 'react';
import { OTP_LENGTH } from '../services/apiConfig';

interface OtpCodeInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  hasError?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  hasError = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    const next = [...value];
    next[index] = digitsOnly ? digitsOnly[digitsOnly.length - 1] : '';
    onChange(next);

    if (digitsOnly && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, key: string) => {
    if (key === 'Backspace' && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    onChange(next);
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  return (
    <fieldset disabled={disabled}>
      <legend className="text-[13px] font-semibold text-[#26364A] mb-2">
        {OTP_LENGTH}-digit verification code
      </legend>
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
        {value.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Verification digit ${index + 1}`}
            aria-invalid={hasError || undefined}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e.key)}
            onPaste={handlePaste}
            className={`h-12 sm:h-14 w-full rounded-xl border bg-[#F8F7F2]/60 text-center font-mono text-[20px] font-semibold text-[#26364A] tabular-nums focus:bg-white focus:outline-none disabled:opacity-55 transition-colors ${
              hasError
                ? 'border-[#D97706] focus:border-[#D97706]'
                : 'border-[#CBD5E1] focus:border-[#2457E6]'
            }`}
          />
        ))}
      </div>
    </fieldset>
  );
}
