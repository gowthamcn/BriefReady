import { useState } from 'react';
import { Eye, EyeOff, Check, X, Lock } from 'lucide-react';
import { evaluatePasswordStrength } from '../types/auth';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  showStrength?: boolean;
  error?: string;
}

const STRENGTH_COLORS = [
  'bg-[#E2E6EC]',
  'bg-[#DC2626]',
  'bg-[#EA580C]',
  'bg-[#FFB45C]',
  'bg-[#2457E6]',
  'bg-[#1E6B4F]',
];

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  autoComplete = 'current-password',
  showStrength = false,
  error,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = evaluatePasswordStrength(value);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#26364A]">
        {label}
      </label>

      <div className="relative">
        <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full h-12 rounded-xl border bg-[#F8F7F2]/55 pl-10 pr-12 text-[14.5px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:outline-none transition-colors ${
            error
              ? 'border-[#D97706] focus:border-[#D97706]'
              : 'border-[#D8DEE7] focus:border-[#2457E6]'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#526478] hover:bg-[#EEF2F6] hover:text-[#26364A] transition-colors"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-[12.5px] font-medium text-[#8A4A00]">
          {error}
        </p>
      )}

      {showStrength && value.length > 0 && (
        <div className="rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#526478]">Password strength</span>
            <span
              className={`font-bold ${
                strength.score === 5
                  ? 'text-[#1E6B4F]'
                  : strength.score >= 3
                    ? 'text-[#8A4A00]'
                    : 'text-[#B91C1C]'
              }`}
            >
              {strength.label}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((bar) => (
              <div
                key={bar}
                className={`h-1.5 rounded-full transition-colors ${
                  bar <= strength.score ? STRENGTH_COLORS[strength.score] : 'bg-[#E2E6EC]'
                }`}
              />
            ))}
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5 text-[12px]">
            {[
              { ok: strength.minLength, text: 'At least 8 characters' },
              { ok: strength.uppercase, text: 'One uppercase letter' },
              { ok: strength.lowercase, text: 'One lowercase letter' },
              { ok: strength.number, text: 'One number (0–9)' },
              { ok: strength.special, text: 'One special character' },
            ].map((rule) => (
              <li
                key={rule.text}
                className={`flex items-center gap-1.5 ${
                  rule.ok ? 'text-[#1E6B4F] font-semibold' : 'text-[#66788D]'
                }`}
              >
                {rule.ok ? (
                  <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.8]" />
                ) : (
                  <X className="h-3.5 w-3.5 shrink-0 text-[#9AA6B5]" />
                )}
                <span>{rule.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
