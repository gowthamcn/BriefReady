import { type MouseEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import {
  AlertCircle,
  Check,
  FileText,
  HelpCircle,
  KeyRound,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

interface ParallaxStageProps {
  children: (layers: {
    prefersReducedMotion: boolean;
    stageRotateX: ReturnType<typeof useTransform<number, number>>;
    stageRotateY: ReturnType<typeof useTransform<number, number>>;
    farX: ReturnType<typeof useTransform<number, number>>;
    farY: ReturnType<typeof useTransform<number, number>>;
    midX: ReturnType<typeof useTransform<number, number>>;
    midY: ReturnType<typeof useTransform<number, number>>;
    nearX: ReturnType<typeof useTransform<number, number>>;
    nearY: ReturnType<typeof useTransform<number, number>>;
  }) => ReactNode;
  ariaLabel: string;
}

function ParallaxStage({ children, ariaLabel }: ParallaxStageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 85, damping: 20, mass: 0.55 });
  const smoothY = useSpring(pointerY, { stiffness: 85, damping: 20, mass: 0.55 });

  const stageRotateX = useTransform(smoothY, [-0.5, 0.5], [8, -6]);
  const stageRotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);

  const farX = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const farY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);

  const midX = useTransform(smoothX, [-0.5, 0.5], [-15, 15]);
  const midY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);

  const nearX = useTransform(smoothX, [-0.5, 0.5], [-22, 22]);
  const nearY = useTransform(smoothY, [-0.5, 0.5], [-18, 18]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      className="scene-3d relative mx-auto flex w-full max-w-[540px] items-center justify-center overflow-visible py-6 sm:py-10 px-2 sm:px-5 select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label={ariaLabel}
      role="img"
    >
      {children({
        prefersReducedMotion,
        stageRotateX,
        stageRotateY,
        farX,
        farY,
        midX,
        midY,
        nearX,
        nearY,
      })}
    </div>
  );
}

const enter = (delay: number) => ({
  duration: 0.55,
  delay,
  ease: [0.16, 1, 0.3, 1] as const,
});

/* -------------------------------------------------------------------------- */
/*  1. LOGIN — 3D PROJECT BRIEF SCENE                                         */
/* -------------------------------------------------------------------------- */
export function LoginBriefScene() {
  return (
    <ParallaxStage ariaLabel="3D illustration of layered BriefReady project brief documents with Confirmed, Unclear, and Missing status badges and checkmarks">
      {({
        prefersReducedMotion,
        stageRotateX,
        stageRotateY,
        farX,
        farY,
        midX,
        midY,
        nearX,
        nearY,
      }) => (
        <div className="relative flex w-full items-center justify-center">
          {/* Far ambient geometric shapes */}
          <motion.div
            style={prefersReducedMotion ? undefined : { x: farX, y: farY }}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <motion.div
              animate={
                prefersReducedMotion ? undefined : { y: [-8, 8, -8], rotate: [10, 18, 10] }
              }
              transition={{ duration: 8.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-2 right-4 sm:right-8 h-20 w-20 sm:h-24 sm:w-24 rounded-[24px] bg-[#EAF2FE] border border-[#C9DAFB]"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [6, -8, 6] }}
              transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
              className="absolute bottom-2 left-2 sm:left-6 h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-[#FFB45C]/30"
            />
            <motion.div
              animate={
                prefersReducedMotion ? undefined : { y: [-5, 5, -5], scale: [1, 1.08, 1] }
              }
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="hidden sm:block absolute top-1/2 -left-1 h-12 w-12 rounded-2xl bg-[#A8DFC8]/45 rotate-12"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { rotate: [0, 360] }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              className="hidden sm:block absolute top-12 left-12 h-5 w-5 rounded-md border-2 border-[#2457E6]/35"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [4, -5, 4] }}
              transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:block absolute top-1/3 right-2 h-3.5 w-3.5 rounded-full bg-[#FFB45C]"
            />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-16 w-[80%] rounded-full bg-[#2457E6]/10 blur-2xl" />
          </motion.div>

          {/* 3D Perspective Stage */}
          <motion.div
            className="preserve-3d relative w-[262px] sm:w-[348px] pt-4 pb-6"
            style={
              prefersReducedMotion
                ? { rotateX: 0, rotateY: 0 }
                : { rotateX: stageRotateX, rotateY: stageRotateY }
            }
          >
            {/* Layered paper backing sheets */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.06)}
              className="absolute inset-x-5 top-8 bottom-3 rounded-[24px] bg-[#EBF7F1] border border-[#BEE5D4] shadow-[0_18px_36px_-22px_rgba(30,107,79,0.2)]"
              style={{ transform: 'translateZ(-60px) translateX(22px) rotate(8deg)' }}
              aria-hidden="true"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.12)}
              className="absolute inset-x-3 top-6 bottom-4 rounded-[24px] bg-[#EAF2FE] border border-[#CFE0FA] shadow-[0_20px_38px_-22px_rgba(36,87,230,0.16)]"
              style={{ transform: 'translateZ(-38px) translateX(12px) rotate(4.5deg)' }}
              aria-hidden="true"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.18)}
              className="absolute inset-x-2 top-4 bottom-5 rounded-[24px] bg-[#FEF6DA] border border-[#F2E0A2] shadow-[0_18px_34px_-22px_rgba(184,98,0,0.15)]"
              style={{ transform: 'translateZ(-18px) translateX(-11px) rotate(-4deg)' }}
              aria-hidden="true"
            />

            {/* Central Document Card */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.015 }}
              transition={enter(0.22)}
              className="relative z-10 rounded-[24px] bg-white border border-[#E2E6EC] p-5 sm:p-6 shadow-[0_28px_56px_-22px_rgba(38,54,74,0.2),0_10px_22px_-12px_rgba(36,87,230,0.12)]"
            >
              <div className="flex items-center justify-between border-b border-[#EEF2F6] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[#2457E6] text-white shadow-[0_8px_18px_-8px_rgba(36,87,230,0.65)]">
                    <FileText className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-medium text-[#66788D]">Project Brief</p>
                    <p
                      className="text-[14px] sm:text-[15px] font-bold text-[#26364A] leading-tight"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Scope Overview
                    </p>
                  </div>
                </div>
                <div className="flex gap-1" aria-hidden="true">
                  <span className="h-2 w-2 rounded-full bg-[#A8DFC8]" />
                  <span className="h-2 w-2 rounded-full bg-[#FFB45C]" />
                  <span className="h-2 w-2 rounded-full bg-[#BFD5FA]" />
                </div>
              </div>

              {/* Clean abstract document lines */}
              <div className="mt-4 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3 space-y-2">
                <div className="h-2 w-3/4 rounded-full bg-[#DCE2EB]" />
                <div className="flex gap-1.5">
                  <div className="h-2 w-2/5 rounded-full bg-[#A8DFC8]" />
                  <div className="h-2 w-1/3 rounded-full bg-[#FFB45C]/70" />
                </div>
              </div>

              {/* Status rows */}
              <div className="mt-3.5 space-y-2">
                <div className="flex items-center justify-between rounded-xl bg-[#EBF7F1] border border-[#A8DFC8] px-3 py-2">
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-[#1E6B4F]">
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    Confirmed
                  </span>
                  <span className="h-1.5 w-10 sm:w-14 rounded-full bg-[#A8DFC8]" />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#FFF5E8] border border-[#FFB45C] px-3 py-2">
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-[#8A4A00]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Unclear
                  </span>
                  <span className="h-1.5 w-8 sm:w-12 rounded-full bg-[#FFB45C]/75" />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#EAF2FE] border border-[#BFD5FA] px-3 py-2">
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-[#1B44BB]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Missing
                  </span>
                  <span className="h-1.5 w-11 sm:w-16 rounded-full bg-[#BFD5FA]" />
                </div>
              </div>
            </motion.div>

            {/* Floating Requirement Card: Confirmed (Top-Right) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(46px) rotate(4deg)' }
                  : { x: midX, y: midY, transform: 'translateZ(46px) rotate(4deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: -14, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={enter(0.32)}
              className="absolute -top-4 -right-5 sm:-right-12 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-4, 6, -4] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.05 }}
                className="rounded-2xl bg-white border border-[#A8DFC8] px-3 py-2.5 sm:px-3.5 sm:py-3 shadow-[0_18px_34px_-16px_rgba(30,107,79,0.28)]"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A8DFC8] text-[#1E6B4F]">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <span className="text-[11.5px] sm:text-[12px] font-bold text-[#1E6B4F]">
                    Confirmed
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-20 sm:w-24 rounded-full bg-[#EBF7F1]" />
              </motion.div>
            </motion.div>

            {/* Floating Mini Document (Top-Left, tablet/desktop) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(34px) rotate(-6deg)' }
                  : { x: farX, y: farY, transform: 'translateZ(34px) rotate(-6deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, x: -16, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={enter(0.38)}
              className="hidden sm:block absolute top-12 -left-14 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [4, -6, 4] }}
                transition={{ duration: 6.1, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                className="w-[116px] rounded-2xl bg-[#FEF6DA] border border-[#F2E0A2] p-3 shadow-[0_16px_30px_-16px_rgba(184,98,0,0.22)]"
              >
                <div className="h-1.5 w-2/3 rounded-full bg-[#FFB45C]" />
                <div className="mt-2 h-1.5 w-full rounded-full bg-white" />
                <div className="mt-1.5 h-1.5 w-4/5 rounded-full bg-white" />
              </motion.div>
            </motion.div>

            {/* Floating Requirement Card: Unclear (Bottom-Left) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(56px) rotate(-3.5deg)' }
                  : { x: nearX, y: nearY, transform: 'translateZ(56px) rotate(-3.5deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={enter(0.44)}
              className="absolute -bottom-2 -left-4 sm:-left-12 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [5, -5, 5] }}
                transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.05 }}
                className="rounded-2xl bg-white border border-[#FFB45C] px-3 py-2.5 sm:px-3.5 sm:py-3 shadow-[0_20px_36px_-16px_rgba(184,98,0,0.28)]"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FFB45C]/35 text-[#8A4A00]">
                    <AlertCircle className="h-3.5 w-3.5 stroke-[2.4]" />
                  </span>
                  <span className="text-[11.5px] sm:text-[12px] font-bold text-[#8A4A00]">
                    Unclear
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-18 sm:w-24 rounded-full bg-[#FFF5E8]" />
              </motion.div>
            </motion.div>

            {/* Floating Requirement Card: Missing (Bottom-Right, sm+) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(64px) rotate(4.5deg)' }
                  : { x: nearX, y: midY, transform: 'translateZ(64px) rotate(4.5deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, x: 16, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={enter(0.5)}
              className="hidden sm:block absolute bottom-6 -right-12 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-4, 6, -4] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.45 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                className="rounded-2xl bg-[#EAF2FE] border border-[#9EC0F8] px-3.5 py-2.5 shadow-[0_18px_32px_-16px_rgba(36,87,230,0.3)]"
              >
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#1B44BB]">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Missing
                </div>
                <div className="mt-1.5 h-1.5 w-20 rounded-full bg-white" />
              </motion.div>
            </motion.div>

            {/* Floating Checkmark Disc */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(72px)' }
                  : { x: nearX, y: farY, transform: 'translateZ(72px)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.56)}
              className="absolute -top-3 left-6 sm:left-10 z-30"
              aria-hidden="true"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-4, 4, -4], rotate: [-5, 5, -5] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#A8DFC8] text-[#1E6B4F] border-2 border-white shadow-[0_12px_22px_-8px_rgba(30,107,79,0.4)]"
              >
                <Check className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[3]" />
              </motion.div>
            </motion.div>

            {/* Animated dashed connector */}
            <svg
              className="pointer-events-none hidden sm:block absolute -top-8 left-14 z-10 h-14 w-32 text-[#2457E6]/40"
              viewBox="0 0 140 60"
              fill="none"
              aria-hidden="true"
              style={{ transform: 'translateZ(20px)' }}
            >
              <motion.path
                d="M10 48 C 36 8, 86 6, 128 24"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="5 5"
                strokeLinecap="round"
                initial={prefersReducedMotion ? undefined : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
              />
              <circle cx="128" cy="24" r="3.5" fill="#FFB45C" />
            </svg>
          </motion.div>
        </div>
      )}
    </ParallaxStage>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. SIGN UP — 3D REGISTRATION PROGRESSION SCENE                            */
/* -------------------------------------------------------------------------- */
interface SignUpJourneySceneProps {
  activeStep: 1 | 2 | 3 | 4 | 'done';
}

export function SignUpJourneyScene({ activeStep }: SignUpJourneySceneProps) {
  const stageIndex =
    activeStep === 1 ? 0 : activeStep === 2 ? 1 : 2; // 0: Personal, 1: Verify, 2: Account

  const stages = [
    { label: 'Personal Information', active: stageIndex === 0, done: stageIndex > 0 },
    { label: 'Email Verification', active: stageIndex === 1, done: stageIndex > 1 },
    { label: 'Account Creation', active: stageIndex === 2, done: activeStep === 'done' },
  ];

  return (
    <ParallaxStage ariaLabel="3D illustration showing BriefReady account onboarding progression: Personal Information, Email Verification envelope with abstract six-slot code visual, and Account Creation card">
      {({
        prefersReducedMotion,
        stageRotateX,
        stageRotateY,
        farX,
        farY,
        midX,
        midY,
        nearX,
        nearY,
      }) => (
        <div className="relative flex w-full flex-col items-center gap-5 sm:gap-7">
          {/* Far ambient geometric shapes */}
          <motion.div
            style={prefersReducedMotion ? undefined : { x: farX, y: farY }}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [-7, 7, -7], rotate: [-12, -5, -12] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-2 left-4 sm:left-8 h-20 w-20 sm:h-24 sm:w-24 rounded-[24px] bg-[#FEF6DA] border border-[#F2E0A2]"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [6, -7, 6] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
              className="absolute bottom-14 right-3 sm:right-6 h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-[#A8DFC8]/40"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { rotate: [0, 360] }}
              transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
              className="hidden sm:block absolute top-1/3 right-4 h-5 w-5 rounded-md border-2 border-[#FFB45C]"
            />
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 h-14 w-[75%] rounded-full bg-[#2457E6]/10 blur-2xl" />
          </motion.div>

          {/* 3D Perspective Stage */}
          <motion.div
            className="preserve-3d relative w-[258px] sm:w-[342px] pt-6 pb-5"
            style={
              prefersReducedMotion
                ? { rotateX: 0, rotateY: 0 }
                : { rotateX: stageRotateX, rotateY: stageRotateY }
            }
          >
            {/* Layered registration document backing sheets */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.06)}
              className="absolute inset-x-4 top-8 bottom-3 rounded-[24px] bg-[#EAF2FE] border border-[#CFE0FA] shadow-[0_18px_36px_-22px_rgba(36,87,230,0.16)]"
              style={{ transform: 'translateZ(-52px) translateX(-18px) rotate(-6deg)' }}
              aria-hidden="true"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.12)}
              className="absolute inset-x-3 top-6 bottom-4 rounded-[24px] bg-[#EBF7F1] border border-[#BEE5D4] shadow-[0_18px_36px_-22px_rgba(30,107,79,0.18)]"
              style={{ transform: 'translateZ(-28px) translateX(16px) rotate(5deg)' }}
              aria-hidden="true"
            />

            {/* Central Animated Verification Envelope Card */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.015 }}
              transition={enter(0.2)}
              className="relative z-10 rounded-[24px] bg-white border border-[#E2E6EC] p-5 sm:p-6 shadow-[0_28px_56px_-22px_rgba(38,54,74,0.2),0_10px_22px_-12px_rgba(36,87,230,0.12)]"
            >
              {/* Envelope visual with subtle animated flap */}
              <div className="relative mx-auto flex flex-col items-center rounded-2xl bg-[#EAF2FE] border border-[#CFE0FA] pt-8 pb-5 px-4 overflow-hidden">
                <motion.div
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : stageIndex === 1
                        ? { y: [-2, -6, -2] }
                        : { y: [0, -3, 0] }
                  }
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10 w-full rounded-xl bg-white border border-[#DCE2EB] px-4 py-3 shadow-[0_10px_22px_-12px_rgba(38,54,74,0.18)]"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2457E6]">
                      <Mail className="h-3.5 w-3.5" />
                      Email verification
                    </span>
                    <span className="h-2 w-2 rounded-full bg-[#A8DFC8]" />
                  </div>

                  {/* Abstract 6-slot verification representation (zero real OTP digits) */}
                  <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5].map((slot) => (
                      <motion.span
                        key={slot}
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : stageIndex === 1
                              ? { scale: [1, 1.08, 1], opacity: [0.65, 1, 0.65] }
                              : undefined
                        }
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          delay: slot * 0.16,
                          ease: 'easeInOut',
                        }}
                        className={`flex h-6 sm:h-7 items-center justify-center rounded-lg border ${
                          stageIndex >= 2
                            ? 'bg-[#EBF7F1] border-[#A8DFC8]'
                            : stageIndex === 1
                              ? 'bg-[#EAF2FE] border-[#9EC0F8]'
                              : 'bg-[#F8F7F2] border-[#DCE2EB]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            stageIndex >= 2
                              ? 'bg-[#1E6B4F]'
                              : stageIndex === 1
                                ? 'bg-[#2457E6]'
                                : 'bg-[#CBD5E1]'
                          }`}
                        />
                      </motion.span>
                    ))}
                  </div>
                </motion.div>

                {/* Subtle pastel envelope flap base accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 left-1/2 h-20 w-40 -translate-x-1/2 rotate-45 rounded-2xl bg-[#CFE0FA]/55"
                />
              </div>

              {/* Clean registration sheet footer bars */}
              <div className="mt-4 flex items-center justify-between border-t border-[#EEF2F6] pt-3.5">
                <div className="space-y-1.5 w-2/3" aria-hidden="true">
                  <div className="h-2 w-4/5 rounded-full bg-[#DCE2EB]" />
                  <div className="h-1.5 w-1/2 rounded-full bg-[#EEF2F6]" />
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF7F1] text-[#1E6B4F] border border-[#A8DFC8]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
            </motion.div>

            {/* Floating Profile Card (Top-Left) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(46px) rotate(-4deg)' }
                  : { x: midX, y: midY, transform: 'translateZ(46px) rotate(-4deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, x: -16, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={enter(0.32)}
              className="absolute -top-3 -left-5 sm:-left-12 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-4, 5, -4] }}
                transition={{ duration: 4.9, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={prefersReducedMotion ? undefined : { y: -6, scale: 1.05 }}
                className="flex items-center gap-2.5 rounded-2xl bg-white border border-[#DCE2EB] px-3 py-2.5 shadow-[0_18px_32px_-16px_rgba(38,54,74,0.2)]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2457E6] text-white">
                  <UserRound className="h-4 w-4" />
                </span>
                <div className="space-y-1.5" aria-hidden="true">
                  <div className="h-1.5 w-14 sm:w-16 rounded-full bg-[#26364A]/20" />
                  <div className="h-1.5 w-10 rounded-full bg-[#FFB45C]" />
                </div>
              </motion.div>
            </motion.div>

            {/* Floating Account Ready Card (Bottom-Right) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(56px) rotate(3.5deg)' }
                  : { x: nearX, y: nearY, transform: 'translateZ(56px) rotate(3.5deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={enter(0.42)}
              className="absolute -bottom-2 -right-4 sm:-right-10 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [5, -5, 5] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
                whileHover={prefersReducedMotion ? undefined : { y: -6, scale: 1.05 }}
                className="flex items-center gap-2 rounded-2xl bg-white border border-[#A8DFC8] px-3 py-2.5 shadow-[0_18px_34px_-16px_rgba(30,107,79,0.28)]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#A8DFC8] text-[#1E6B4F]">
                  <Check className="h-4 w-4 stroke-[3]" />
                </span>
                <span className="text-[11.5px] sm:text-[12px] font-bold text-[#1E6B4F] whitespace-nowrap">
                  Protected account
                </span>
              </motion.div>
            </motion.div>

            {/* Floating Orange Checkmark Disc (Top-Right) */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(68px)' }
                  : { x: nearX, y: farY, transform: 'translateZ(68px)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.5)}
              className="absolute -top-2 right-5 sm:right-8 z-30"
              aria-hidden="true"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-3, 4, -3], rotate: [-4, 4, -4] }}
                transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#FFB45C] text-[#26364A] border-2 border-white shadow-[0_10px_20px_-8px_rgba(184,98,0,0.4)]"
              >
                <Check className="h-4 w-4 stroke-[3]" />
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Visual Progression Strip: Personal Information -> Email Verification -> Account Creation */}
          <div className="relative z-10 w-full max-w-[460px] rounded-2xl bg-white/90 border border-[#E2E6EC] p-3 sm:p-3.5 shadow-[0_14px_28px_-20px_rgba(38,54,74,0.16)]">
            <ol className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11.5px]">
              {stages.map((st, idx) => (
                <li key={st.label} className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                      st.done
                        ? 'bg-[#A8DFC8] text-[#1E6B4F]'
                        : st.active
                          ? 'bg-[#2457E6] text-white'
                          : 'bg-[#EEF2F6] text-[#66788D]'
                    }`}
                  >
                    {st.done ? <Check className="h-3 w-3 stroke-[3]" /> : idx + 1}
                  </span>
                  <span
                    className={`font-semibold whitespace-nowrap transition-colors ${
                      st.active
                        ? 'text-[#2457E6]'
                        : st.done
                          ? 'text-[#1E6B4F]'
                          : 'text-[#66788D]'
                    }`}
                  >
                    {st.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </ParallaxStage>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. FORGOT PASSWORD — 3D RECOVERY SCENE                                    */
/* -------------------------------------------------------------------------- */
export function RecoveryScene() {
  return (
    <ParallaxStage ariaLabel="3D illustration showing a recovery envelope, verification document, and account key shield">
      {({
        prefersReducedMotion,
        stageRotateX,
        stageRotateY,
        farX,
        farY,
        midX,
        midY,
        nearX,
        nearY,
      }) => (
        <div className="relative flex w-full items-center justify-center">
          <motion.div
            style={prefersReducedMotion ? undefined : { x: farX, y: farY }}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [-7, 7, -7], rotate: [8, 16, 8] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-2 right-6 h-20 w-20 rounded-[24px] bg-[#EAF2FE] border border-[#CFE0FA]"
            />
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [5, -7, 5] }}
              transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
              className="absolute bottom-2 left-4 h-16 w-16 rounded-full bg-[#FEF6DA] border border-[#F2E0A2]"
            />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-14 w-[76%] rounded-full bg-[#2457E6]/10 blur-2xl" />
          </motion.div>

          <motion.div
            className="preserve-3d relative w-[250px] sm:w-[322px] pt-5 pb-6"
            style={
              prefersReducedMotion
                ? { rotateX: 0, rotateY: 0 }
                : { rotateX: stageRotateX, rotateY: stageRotateY }
            }
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.08)}
              className="absolute inset-x-4 top-8 bottom-3 rounded-[24px] bg-[#FEF6DA] border border-[#F2E0A2]"
              style={{ transform: 'translateZ(-42px) translateX(-16px) rotate(-5.5deg)' }}
              aria-hidden="true"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={enter(0.14)}
              className="absolute inset-x-3 top-6 bottom-4 rounded-[24px] bg-[#EBF7F1] border border-[#BEE5D4]"
              style={{ transform: 'translateZ(-22px) translateX(14px) rotate(4.5deg)' }}
              aria-hidden="true"
            />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.015 }}
              transition={enter(0.22)}
              className="relative z-10 rounded-[24px] bg-white border border-[#E2E6EC] p-5 sm:p-6 shadow-[0_26px_54px_-22px_rgba(38,54,74,0.2),0_10px_20px_-12px_rgba(36,87,230,0.12)]"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF2FE] border border-[#CFE0FA] text-[#2457E6]">
                <KeyRound className="h-7 w-7" />
              </div>

              <div className="mt-4 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3.5 space-y-2.5">
                <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-[#526478]">
                  <Mail className="h-3.5 w-3.5 text-[#2457E6]" />
                  Account Recovery
                </div>
                <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      className="flex h-6 items-center justify-center rounded-lg border border-[#DCE2EB] bg-white"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2457E6]/50" />
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Floating Shield Card */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(48px) rotate(4deg)' }
                  : { x: midX, y: midY, transform: 'translateZ(48px) rotate(4deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={enter(0.35)}
              className="absolute -top-2 -right-4 sm:-right-10 z-20"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [-4, 5, -4] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                className="flex items-center gap-2 rounded-2xl bg-white border border-[#A8DFC8] px-3 py-2 shadow-[0_16px_30px_-14px_rgba(30,107,79,0.28)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A8DFC8] text-[#1E6B4F]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11.5px] font-bold text-[#1E6B4F]">Safe reset</span>
              </motion.div>
            </motion.div>

            {/* Floating Envelope Mini Badge */}
            <motion.div
              style={
                prefersReducedMotion
                  ? { transform: 'translateZ(56px) rotate(-5deg)' }
                  : { x: nearX, y: nearY, transform: 'translateZ(56px) rotate(-5deg)' }
              }
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={enter(0.45)}
              className="absolute -bottom-1 -left-4 sm:-left-9 z-20"
              aria-hidden="true"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [4, -5, 4] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFB45C] text-[#26364A] border-2 border-white shadow-[0_14px_26px_-10px_rgba(184,98,0,0.4)]"
              >
                <Mail className="h-5 w-5" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </ParallaxStage>
  );
}
