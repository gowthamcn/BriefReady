import { useState, useEffect, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  User,
  Phone,
  AtSign,
  CheckCircle2,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { AppRoute } from '../types/brief';
import { evaluatePasswordStrength, UserProfile } from '../types/auth';
import { BrandLogo } from './BrandLogo';
import { PasswordInput } from './PasswordInput';
import { OtpCodeInput } from './OtpCodeInput';
import { LoginBriefScene, RecoveryScene, SignUpJourneyScene } from './Auth3DVisuals';
import { OTP_EXPIRY_MINUTES, OTP_LENGTH } from '../services/apiConfig';
import { loginWithPassword, registerAccount } from '../services/authService';
import { sendRegistrationOtp, verifyRegistrationOtp } from '../services/otpService';
import {
  completePasswordReset,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
} from '../services/passwordRecoveryService';

interface AuthPageProps {
  mode: 'login' | 'signup' | 'forgot-password';
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (user: UserProfile) => void;
}

const SIGNUP_STEPS = [
  { id: 1, label: 'Personal' },
  { id: 2, label: 'Verify Email' },
  { id: 3, label: 'Password' },
  { id: 4, label: 'Confirm' },
];

export function AuthPage({ mode, onNavigate, onAuthenticated }: AuthPageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  // Shared feedback
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ tone: 'info' | 'success' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // 4-step Sign Up state
  const [signupStep, setSignupStep] = useState<1 | 2 | 3 | 4 | 'done'>(1);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [signupOtp, setSignupOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [otpSent, setOtpSent] = useState(false);
  const [otpDeliveryState, setOtpDeliveryState] = useState<
    'idle' | 'sent' | 'unavailable' | 'error'
  >('idle');
  const [otpAction, setOtpAction] = useState<'idle' | 'sending' | 'verifying'>('idle');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);
  const [otpVerifyError, setOtpVerifyError] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot Password state
  const [resetStep, setResetStep] = useState<1 | 2 | 3 | 'done'>(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [resetCooldown, setResetCooldown] = useState(0);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    setError('');
    setNotice(null);
    setBusy(false);
  }, [mode]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => setOtpCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  useEffect(() => {
    if (otpExpirySeconds <= 0) return;
    const t = window.setInterval(() => setOtpExpirySeconds((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [otpExpirySeconds]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = window.setInterval(() => setResetCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [resetCooldown]);

  // --- LOGIN HANDLER (UNCHANGED) ---
  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);

    if (!loginIdentifier.trim()) {
      setError('Please enter your username or email address.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setBusy(true);
    const res = await loginWithPassword({
      identifier: loginIdentifier,
      password: loginPassword,
      rememberMe,
    });
    setBusy(false);

    if (res.status === 'ok' && res.data) {
      onAuthenticated(res.data);
      return;
    }

    if (res.status === 'not_configured') {
      setNotice({ tone: 'warning', text: res.message });
      return;
    }

    setError(res.message);
  };

  // --- SIGN UP HANDLERS (UNCHANGED) ---
  const validateStep1 = () => {
    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return false;
    }
    if (!/^[a-zA-Z0-9._-]{3,24}$/.test(username.trim())) {
      setError('Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.');
      return false;
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(phone.trim())) {
      setError('Please enter a valid phone number.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return false;
    }
    return true;
  };

  const handleStep1Next = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);
    if (!validateStep1()) return;

    // If this email is already verified with a real backend token, go straight ahead
    if (verificationToken) {
      setSignupStep(2);
      return;
    }

    const sent = await handleSendSignupOtp();
    if (sent) {
      setSignupStep(2);
    }
  };

  const handleSendSignupOtp = async (): Promise<boolean> => {
    setError('');
    setNotice(null);
    setOtpVerifyError(false);
    setOtpAction('sending');
    setBusy(true);
    const res = await sendRegistrationOtp(email);
    setBusy(false);
    setOtpAction('idle');

    if (res.status === 'error') {
      setOtpDeliveryState('error');
      setError(res.message);
      return false;
    }

    if (res.status === 'not_configured') {
      // Never pretend an OTP was sent or start a fake countdown when service is disconnected
      setOtpSent(false);
      setOtpCooldown(0);
      setOtpExpirySeconds(0);
      setOtpDeliveryState('unavailable');
      setNotice({ tone: 'warning', text: res.message });
      return false;
    }

    setOtpSent(true);
    setOtpDeliveryState('sent');
    setSignupOtp(Array(OTP_LENGTH).fill(''));
    setVerificationToken(null);
    setOtpCooldown(res.data?.cooldownSeconds ?? 60);
    setOtpExpirySeconds((res.data?.expiresInMinutes ?? OTP_EXPIRY_MINUTES) * 60);
    setNotice({ tone: 'success', text: res.message });
    return true;
  };

  const handleVerifySignupOtp = async () => {
    setError('');
    setNotice(null);
    setOtpVerifyError(false);

    if (otpSent && otpExpirySeconds === 0 && !verificationToken) {
      setOtpVerifyError(true);
      setError('This verification code has expired. Please request a new OTP.');
      return;
    }

    const code = signupOtp.join('');
    if (code.length !== OTP_LENGTH || !/^\d{6}$/.test(code)) {
      setOtpVerifyError(true);
      setError(`Please enter all ${OTP_LENGTH} digits of your verification code.`);
      return;
    }

    setOtpAction('verifying');
    setBusy(true);
    const res = await verifyRegistrationOtp(email, code);
    setBusy(false);
    setOtpAction('idle');

    if (res.status === 'ok' && res.data?.verificationToken) {
      setVerificationToken(res.data.verificationToken);
      setOtpExpirySeconds(0);
      setOtpVerifyError(false);
      setNotice({ tone: 'success', text: res.message });
      setSignupStep(3);
      return;
    }

    if (res.status === 'not_configured') {
      setOtpVerifyError(true);
      setOtpDeliveryState('unavailable');
      setNotice({ tone: 'warning', text: res.message });
      return;
    }

    setOtpVerifyError(true);
    setError(res.message);
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStep3Next = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);

    const check = evaluatePasswordStrength(signupPassword);
    if (!check.isValid) {
      setError(
        'Your password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      );
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    setSignupStep(4);
  };

  const handleCompleteRegistration = async () => {
    setError('');
    setNotice(null);

    if (!verificationToken) {
      setNotice({
        tone: 'warning',
        text: 'Please verify your email address before creating your account.',
      });
      return;
    }

    setBusy(true);
    const res = await registerAccount({
      fullName,
      username,
      phone,
      email,
      password: signupPassword,
      verificationToken,
    });
    setBusy(false);

    if (res.status === 'ok') {
      setSignupStep('done');
      setNotice({ tone: 'success', text: res.message });
      return;
    }

    if (res.status === 'not_configured') {
      setNotice({ tone: 'warning', text: res.message });
      return;
    }

    setError(res.message);
  };

  // --- FORGOT PASSWORD HANDLERS (UNCHANGED) ---
  const handleResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setError('Please enter your registered email address.');
      return;
    }
    setBusy(true);
    const res = await requestPasswordResetOtp(resetEmail);
    setBusy(false);

    if (res.status === 'error') {
      setError(res.message);
      return;
    }
    if (res.status === 'not_configured') {
      setNotice({ tone: 'warning', text: res.message });
      return;
    }
    setResetCooldown(res.data?.cooldownSeconds ?? 60);
    setNotice({ tone: 'success', text: res.message });
    setResetStep(2);
  };

  const handleResetVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);
    const code = resetOtp.join('');
    if (code.length !== OTP_LENGTH) {
      setError(`Please enter all ${OTP_LENGTH} digits of your reset code.`);
      return;
    }
    setBusy(true);
    const res = await verifyPasswordResetOtp(resetEmail, code);
    setBusy(false);

    if (res.status === 'ok' && res.data?.resetToken) {
      setResetToken(res.data.resetToken);
      setNotice({ tone: 'success', text: res.message });
      setResetStep(3);
      return;
    }
    if (res.status === 'not_configured') {
      setNotice({ tone: 'warning', text: res.message });
      return;
    }
    setError(res.message);
  };

  const handleResetSubmitPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice(null);
    const check = evaluatePasswordStrength(newPassword);
    if (!check.isValid) {
      setError('Password must meet all five requirements.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (!resetToken) {
      setNotice({
        tone: 'warning',
        text: 'Please verify your reset code before updating your password.',
      });
      return;
    }
    setBusy(true);
    const res = await completePasswordReset(resetToken, newPassword);
    setBusy(false);

    if (res.status === 'ok') {
      setResetStep('done');
      setNotice({ tone: 'success', text: res.message });
      return;
    }
    if (res.status === 'not_configured') {
      setNotice({ tone: 'warning', text: res.message });
      return;
    }
    setError(res.message);
  };

  const fieldAnim = (delay: number) =>
    prefersReducedMotion
      ? undefined
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  const stepAnim = {
    initial: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 14 },
    animate: { opacity: 1, x: 0 },
    exit: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -14 },
    transition: { duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] as const },
  };

  const isVisualLeft = mode === 'signup' || mode === 'forgot-password';

  return (
    <div className="relative min-h-screen paper-grid overflow-x-clip flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
      {/* Subtle warm editorial corner glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#EAF2FE] opacity-90 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-[#EBF7F1] opacity-90 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1180px] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
        {/* === 3D VISUAL COLUMN === */}
        {/* Mobile/tablet: always shown compactly above the form; Desktop: right on Login, left on Sign Up & Forgot Password */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className={`flex items-center justify-center lg:col-span-6 ${
            isVisualLeft ? 'order-1 lg:order-1' : 'order-1 lg:order-2'
          }`}
        >
          <div className="relative w-full overflow-hidden sm:overflow-visible rounded-[30px] border border-[#E2E6EC]/85 bg-gradient-to-br from-white/75 via-[#EAF2FE]/45 to-[#EBF7F1]/55 px-3 sm:px-6 py-4 sm:py-8 shadow-[0_24px_60px_-34px_rgba(38,54,74,0.16)]">
            {mode === 'login' && <LoginBriefScene />}
            {mode === 'signup' && <SignUpJourneyScene activeStep={signupStep} />}
            {mode === 'forgot-password' && <RecoveryScene />}
          </div>
        </motion.div>

        {/* === FORM COLUMN === */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className={`w-full lg:col-span-6 flex justify-center ${
            isVisualLeft ? 'order-2 lg:order-2' : 'order-2 lg:order-1'
          }`}
        >
          <div className="w-full max-w-[500px] rounded-[28px] bg-white border border-[#E2E6EC] p-6 sm:p-9 shadow-[0_28px_60px_-26px_rgba(38,54,74,0.18)]">
            <div className="flex items-center justify-between">
              <BrandLogo onClick={() => onNavigate('login')} size="md" />
            </div>

            {/* === LOGIN === */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="mt-7 space-y-4" noValidate>
                <motion.div {...fieldAnim(0.04)}>
                  <h1
                    className="text-[28px] sm:text-[32px] font-extrabold tracking-[-0.025em] leading-[1.12] text-[#26364A]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Welcome Back!
                  </h1>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#526478]">
                    Your projects deserve clarity. Let’s get back to work.
                  </p>
                </motion.div>

                <motion.div {...fieldAnim(0.08)} className="pt-1">
                  <label
                    htmlFor="login-identifier"
                    className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                  >
                    Username or email
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => {
                        setLoginIdentifier(e.target.value);
                        if (error) setError('');
                        if (notice) setNotice(null);
                      }}
                      placeholder="username or you@email.com"
                      className="w-full h-12 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-4 text-[14.5px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                    />
                  </div>
                </motion.div>

                <motion.div {...fieldAnim(0.12)}>
                  <PasswordInput
                    id="login-password"
                    label="Password"
                    value={loginPassword}
                    onChange={(v) => {
                      setLoginPassword(v);
                      if (error) setError('');
                      if (notice) setNotice(null);
                    }}
                    autoComplete="current-password"
                  />
                </motion.div>

                <motion.div
                  {...fieldAnim(0.16)}
                  className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[13px]"
                >
                  <label className="inline-flex items-center gap-2 text-[#526478] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2457E6]"
                    />
                    Remember Me
                  </label>

                  <button
                    type="button"
                    onClick={() => onNavigate('forgot-password')}
                    className="font-semibold text-[#2457E6] hover:text-[#1B44BB] transition-colors"
                  >
                    Forgot Password?
                  </button>
                </motion.div>

                {notice && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-4 py-3 text-[13px] font-medium text-[#8A4A00]"
                  >
                    {notice.text}
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-4 py-2.5 text-[13px] font-medium text-[#8A4A00]"
                  >
                    {error}
                  </p>
                )}

                <motion.div {...fieldAnim(0.2)}>
                  <motion.button
                    type="submit"
                    disabled={busy}
                    whileHover={prefersReducedMotion || busy ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                    className="inline-flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] disabled:opacity-60 transition-colors"
                  >
                    {busy ? 'Signing in…' : 'Login'}
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </motion.div>

                <motion.p
                  {...fieldAnim(0.24)}
                  className="border-t border-[#EEF2F6] pt-5 text-center text-[13.5px] text-[#526478]"
                >
                  Don’t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="font-semibold text-[#2457E6] hover:text-[#1B44BB]"
                  >
                    Sign Up
                  </button>
                </motion.p>
              </form>
            )}

            {/* === 4-STEP SIGN UP === */}
            {mode === 'signup' && (
              <div className="mt-7 space-y-5">
                {signupStep !== 'done' && (
                  <>
                    <div>
                      <h1
                        className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#26364A]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Create your account
                      </h1>
                      <p className="mt-1 text-[14px] text-[#526478]">
                        Enter your details and verify your email to get started.
                      </p>
                    </div>

                    {/* Stepper */}
                    <ol className="grid grid-cols-4 gap-2" aria-label="Registration steps">
                      {SIGNUP_STEPS.map((st) => {
                        const isActive = signupStep === st.id;
                        const isDone = typeof signupStep === 'number' && signupStep > st.id;
                        return (
                          <li key={st.id} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                isDone
                                  ? 'bg-[#1E6B4F]'
                                  : isActive
                                    ? 'bg-[#2457E6]'
                                    : 'bg-[#E2E6EC]'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-semibold truncate ${
                                isActive
                                  ? 'text-[#2457E6]'
                                  : isDone
                                    ? 'text-[#1E6B4F]'
                                    : 'text-[#66788D]'
                              }`}
                            >
                              {st.id}. {st.label}
                            </p>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}

                {notice && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${
                      notice.tone === 'success'
                        ? 'bg-[#EBF7F1] border-[#A8DFC8] text-[#1E6B4F]'
                        : notice.tone === 'warning'
                          ? 'bg-[#FFF5E8] border-[#FFB45C] text-[#8A4A00]'
                          : 'bg-[#F8F7F2] border-[#DCE2EB] text-[#26364A]'
                    }`}
                  >
                    {notice.text}
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-4 py-2.5 text-[13px] font-medium text-[#8A4A00]"
                  >
                    {error}
                  </p>
                )}

                <AnimatePresence mode="wait">
                  {/* Step 1: Personal Information */}
                  {signupStep === 1 && (
                    <motion.form
                      key="signup-step-1"
                      {...stepAnim}
                      onSubmit={handleStep1Next}
                      className="space-y-4"
                      noValidate
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="su-fullname"
                            className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                          >
                            Full name
                          </label>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                            <input
                              id="su-fullname"
                              type="text"
                              autoComplete="name"
                              value={fullName}
                              onChange={(e) => {
                                setFullName(e.target.value);
                                if (error) setError('');
                              }}
                              placeholder="Your full name"
                              className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-3.5 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="su-username"
                            className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                          >
                            Username
                          </label>
                          <div className="relative">
                            <AtSign className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                            <input
                              id="su-username"
                              type="text"
                              autoComplete="username"
                              value={username}
                              onChange={(e) => {
                                setUsername(e.target.value);
                                if (error) setError('');
                              }}
                              placeholder="username"
                              className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-3.5 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="su-phone"
                          className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                        >
                          Phone number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                          <input
                            id="su-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="Enter phone number"
                            className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-3.5 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="su-email"
                          className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                        >
                          Email address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                          <input
                            id="su-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                              const nextEmail = e.target.value;
                              if (nextEmail.trim().toLowerCase() !== email.trim().toLowerCase()) {
                                setVerificationToken(null);
                                setOtpSent(false);
                                setOtpDeliveryState('idle');
                                setOtpCooldown(0);
                                setOtpExpirySeconds(0);
                                setSignupOtp(Array(OTP_LENGTH).fill(''));
                                setOtpVerifyError(false);
                              }
                              setEmail(nextEmail);
                              if (error) setError('');
                            }}
                            placeholder="you@gmail.com"
                            className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-3.5 text-[14px] text-[#26364A] placeholder:text-[#8A98A9] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <p className="text-[12.5px] font-medium text-[#526478]">
                          Verify your email address to continue.
                        </p>
                        <motion.button
                          type="submit"
                          disabled={busy}
                          whileHover={prefersReducedMotion || busy ? undefined : { y: -1 }}
                          whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                          className="inline-flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] disabled:opacity-60 transition-colors"
                        >
                          {otpAction === 'sending' ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Sending verification code...
                            </>
                          ) : (
                            <>
                              Email Verification
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </motion.button>
                      </div>
                    </motion.form>
                  )}

                  {/* Step 2: Email Verification (OTP) */}
                  {signupStep === 2 && (
                    <motion.div
                      key="signup-step-2"
                      {...stepAnim}
                      className="space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3.5 text-[13.5px] text-[#26364A]">
                        <span className="min-w-0 break-all">
                          <span className="text-[#526478]">Email to verify: </span>
                          <strong>{email}</strong>
                        </span>
                        {verificationToken ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#1E6B4F] shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        ) : otpDeliveryState === 'sent' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#2457E6] shrink-0">
                            <Mail className="h-3.5 w-3.5" />
                            Code sent
                          </span>
                        ) : otpDeliveryState === 'unavailable' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#8A4A00] shrink-0">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Unavailable
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <motion.button
                          type="button"
                          disabled={busy || otpCooldown > 0}
                          whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.98 }}
                          onClick={handleSendSignupOtp}
                          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[13.5px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-55 transition-colors tabular-nums"
                        >
                          {otpAction === 'sending' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : otpSent ? (
                            <RefreshCw className="h-4 w-4" />
                          ) : (
                            <Mail className="h-4 w-4" />
                          )}
                          {otpAction === 'sending'
                            ? 'Sending verification code...'
                            : otpCooldown > 0
                              ? `Resend OTP in ${otpCooldown}s`
                              : otpSent
                                ? 'Resend OTP'
                                : 'Send OTP'}
                        </motion.button>

                        <span className="text-[12.5px] font-medium text-[#526478] tabular-nums">
                          {verificationToken
                            ? 'Email verified'
                            : otpSent && otpExpirySeconds > 0
                              ? `Code expires in ${formatCountdown(otpExpirySeconds)}`
                              : otpSent && otpExpirySeconds === 0
                                ? 'Code expired — resend to continue'
                                : `Valid for ${OTP_EXPIRY_MINUTES} minutes once sent`}
                        </span>
                      </div>

                      <OtpCodeInput
                        value={signupOtp}
                        disabled={busy}
                        hasError={otpVerifyError}
                        onChange={(next) => {
                          setSignupOtp(next);
                          if (otpVerifyError) setOtpVerifyError(false);
                          if (error) setError('');
                        }}
                      />

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setError('');
                            setNotice(null);
                            setOtpVerifyError(false);
                            setSignupStep(1);
                          }}
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13.5px] font-semibold text-[#26364A] hover:bg-[#F8F7F2] disabled:opacity-55"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Back
                        </button>

                        <motion.button
                          type="button"
                          disabled={busy || Boolean(verificationToken)}
                          whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                          onClick={handleVerifySignupOtp}
                          className="inline-flex flex-1 h-11 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-60"
                        >
                          {otpAction === 'verifying' && <Loader2 className="h-4 w-4 animate-spin" />}
                          {otpAction === 'verifying'
                            ? 'Verifying…'
                            : verificationToken
                              ? 'Email Verified'
                              : 'Verify OTP'}
                        </motion.button>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 3: Password Creation */}
                  {signupStep === 3 && (
                    <motion.form
                      key="signup-step-3"
                      {...stepAnim}
                      onSubmit={handleStep3Next}
                      className="space-y-4"
                      noValidate
                    >
                      <PasswordInput
                        id="su-password"
                        label="Create password"
                        value={signupPassword}
                        onChange={(v) => {
                          setSignupPassword(v);
                          if (error) setError('');
                        }}
                        autoComplete="new-password"
                        placeholder="Create a strong password"
                        showStrength
                      />

                      <PasswordInput
                        id="su-confirm-password"
                        label="Confirm password"
                        value={confirmPassword}
                        onChange={(v) => {
                          setConfirmPassword(v);
                          if (error) setError('');
                        }}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        error={
                          confirmPassword.length > 0 && confirmPassword !== signupPassword
                            ? 'Passwords do not match.'
                            : undefined
                        }
                      />

                      <div className="flex gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setSignupStep(2);
                          }}
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13.5px] font-semibold text-[#26364A] hover:bg-[#F8F7F2]"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Back
                        </button>
                        <motion.button
                          type="submit"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                          className="inline-flex flex-1 h-11 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[14.5px] font-semibold text-white hover:bg-[#1B44BB]"
                        >
                          Review Account
                          <ArrowRight className="h-4 w-4" />
                        </motion.button>
                      </div>
                    </motion.form>
                  )}

                  {/* Step 4: Account Creation Summary */}
                  {signupStep === 4 && (
                    <motion.div
                      key="signup-step-4"
                      {...stepAnim}
                      className="space-y-4"
                    >
                      <div className="rounded-2xl bg-[#F8F7F2] border border-[#E2E6EC] p-5 space-y-2.5 text-[14px]">
                        <div className="flex justify-between gap-4">
                          <span className="text-[#526478]">Full name</span>
                          <span className="font-semibold text-[#26364A] text-right">{fullName}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#526478]">Username</span>
                          <span className="font-semibold text-[#26364A] text-right">@{username}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#526478]">Phone</span>
                          <span className="font-semibold text-[#26364A] text-right tabular-nums">{phone}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#526478]">Email</span>
                          <span className="font-semibold text-[#26364A] text-right break-all">{email}</span>
                        </div>
                        <div className="flex justify-between gap-4 pt-2 border-t border-[#E2E6EC]">
                          <span className="text-[#526478]">Email verification</span>
                          <span
                            className={`font-bold ${
                              verificationToken ? 'text-[#1E6B4F]' : 'text-[#8A4A00]'
                            }`}
                          >
                            {verificationToken ? 'Verified' : 'Not verified'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-[#526478]">Password</span>
                          <span className="font-semibold text-[#1E6B4F]">Meets requirements</span>
                        </div>
                      </div>

                      <div className="flex gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setSignupStep(3);
                          }}
                          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[14px] font-semibold text-[#26364A] hover:bg-[#F8F7F2]"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Back
                        </button>
                        <motion.button
                          type="button"
                          disabled={busy || !verificationToken}
                          whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                          onClick={handleCompleteRegistration}
                          className="inline-flex flex-1 h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] px-5 text-[15px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {busy ? 'Creating account…' : 'Create Account'}
                        </motion.button>
                      </div>
                    </motion.div>
                  )}

                  {signupStep === 'done' && (
                    <motion.div
                      key="signup-step-done"
                      {...stepAnim}
                      className="space-y-4 py-4 text-center"
                    >
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A8DFC8] text-[#1E6B4F]">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>
                      <h2 className="text-[24px] font-extrabold text-[#26364A]">Account created</h2>
                      <p className="text-[14.5px] text-[#526478]">
                        Your account is ready. Please log in with your username or email and password.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className="inline-flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white hover:bg-[#1B44BB]"
                      >
                        Continue to Login
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {signupStep !== 'done' && (
                  <p className="border-t border-[#EEF2F6] pt-4 text-center text-[13.5px] text-[#526478]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-semibold text-[#2457E6] hover:text-[#1B44BB]"
                    >
                      Login
                    </button>
                  </p>
                )}
              </div>
            )}

            {/* === FORGOT PASSWORD === */}
            {mode === 'forgot-password' && (
              <div className="mt-7 space-y-5">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#526478] hover:text-[#2457E6] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Login
                </button>

                <div>
                  <h1
                    className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#26364A]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Reset your password
                  </h1>
                  <p className="mt-1 text-[14px] text-[#526478]">
                    Enter your registered email to verify your identity and set a new password.
                  </p>
                </div>

                {notice && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${
                      notice.tone === 'success'
                        ? 'bg-[#EBF7F1] border-[#A8DFC8] text-[#1E6B4F]'
                        : notice.tone === 'warning'
                          ? 'bg-[#FFF5E8] border-[#FFB45C] text-[#8A4A00]'
                          : 'bg-[#F8F7F2] border-[#DCE2EB] text-[#26364A]'
                    }`}
                  >
                    {notice.text}
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-4 py-2.5 text-[13px] font-medium text-[#8A4A00]"
                  >
                    {error}
                  </p>
                )}

                <AnimatePresence mode="wait">
                  {resetStep === 1 && (
                    <motion.form
                      key="reset-step-1"
                      {...stepAnim}
                      onSubmit={handleResetRequest}
                      className="space-y-4"
                      noValidate
                    >
                      <div>
                        <label
                          htmlFor="reset-email"
                          className="block text-[13px] font-semibold text-[#26364A] mb-1.5"
                        >
                          Registered email address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#66788D]" />
                          <input
                            id="reset-email"
                            type="email"
                            autoComplete="email"
                            value={resetEmail}
                            onChange={(e) => {
                              setResetEmail(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="you@email.com"
                            className="w-full h-12 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/55 pl-10 pr-4 text-[14.5px] text-[#26364A] focus:bg-white focus:border-[#2457E6] focus:outline-none transition-colors"
                          />
                        </div>
                      </div>
                      <motion.button
                        type="submit"
                        disabled={busy}
                        whileHover={prefersReducedMotion || busy ? undefined : { y: -1 }}
                        whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                        className="inline-flex w-full h-12 items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(36,87,230,0.65)] hover:bg-[#1B44BB] disabled:opacity-60"
                      >
                        {busy ? 'Requesting…' : 'Send Reset Code'}
                        <ArrowRight className="h-4 w-4" />
                      </motion.button>
                    </motion.form>
                  )}

                  {resetStep === 2 && (
                    <motion.form
                      key="reset-step-2"
                      {...stepAnim}
                      onSubmit={handleResetVerify}
                      className="space-y-4"
                      noValidate
                    >
                      <OtpCodeInput value={resetOtp} onChange={setResetOtp} />
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <button
                          type="button"
                          disabled={resetCooldown > 0 || busy}
                          onClick={() => handleResetRequest({ preventDefault: () => {} } as FormEvent)}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#2457E6] disabled:text-[#7D8C9E] tabular-nums"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {resetCooldown > 0 ? `Resend in ${resetCooldown}s` : 'Resend code'}
                        </button>
                      </div>
                      <motion.button
                        type="submit"
                        disabled={busy}
                        whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                        className="inline-flex w-full h-12 items-center justify-center rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-60"
                      >
                        {busy ? 'Verifying…' : 'Verify Code'}
                      </motion.button>
                    </motion.form>
                  )}

                  {resetStep === 3 && (
                    <motion.form
                      key="reset-step-3"
                      {...stepAnim}
                      onSubmit={handleResetSubmitPassword}
                      className="space-y-4"
                      noValidate
                    >
                      <PasswordInput
                        id="reset-new-password"
                        label="New password"
                        value={newPassword}
                        onChange={setNewPassword}
                        autoComplete="new-password"
                        showStrength
                      />
                      <PasswordInput
                        id="reset-confirm-password"
                        label="Confirm new password"
                        value={confirmNewPassword}
                        onChange={setConfirmNewPassword}
                        autoComplete="new-password"
                        error={
                          confirmNewPassword && confirmNewPassword !== newPassword
                            ? 'Passwords do not match.'
                            : undefined
                        }
                      />
                      <motion.button
                        type="submit"
                        disabled={busy || !resetToken}
                        whileTap={prefersReducedMotion || busy ? undefined : { scale: 0.985 }}
                        className="inline-flex w-full h-12 items-center justify-center rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {busy ? 'Updating…' : 'Update Password'}
                      </motion.button>
                    </motion.form>
                  )}

                  {resetStep === 'done' && (
                    <motion.div
                      key="reset-step-done"
                      {...stepAnim}
                      className="space-y-4 py-3 text-center"
                    >
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A8DFC8] text-[#1E6B4F]">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <p className="text-[15px] font-semibold text-[#26364A]">
                        Your password has been updated.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className="inline-flex w-full h-12 items-center justify-center rounded-xl bg-[#2457E6] text-[15px] font-semibold text-white hover:bg-[#1B44BB]"
                      >
                        Return to Login
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
