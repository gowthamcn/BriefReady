import { type MouseEvent } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import {
  Check,
  AlertCircle,
  HelpCircle,
  Link2,
  FileText,
  MessageSquareQuote,
  SquareCheckBig,
} from 'lucide-react';

export function FloatingDocumentVisual() {
  const prefersReducedMotion = useReducedMotion();

  // Smooth spring-damped pointer coordinates for layered 3D parallax
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 20, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 20, mass: 0.5 });

  // Perspective tilt of the central stage
  const stageRotateX = useTransform(smoothY, [-0.5, 0.5], [9, -7]);
  const stageRotateY = useTransform(smoothX, [-0.5, 0.5], [-11, 11]);

  // Distinct parallax translation speeds for foreground/midground/background layers
  const farX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const farY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);

  const midX = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const midY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);

  const nearX = useTransform(smoothX, [-0.5, 0.5], [-28, 28]);
  const nearY = useTransform(smoothY, [-0.5, 0.5], [-22, 22]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(x);
    pointerY.set(y);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const enterTransition = (delay: number) => ({
    duration: 0.55,
    delay,
    ease: [0.16, 1, 0.3, 1] as const,
  });

  return (
    <div
      className="scene-3d relative mx-auto flex w-full max-w-[600px] items-center justify-center py-10 sm:py-14 px-2 sm:px-6 select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Interactive 3D composition showing a central BriefReady project brief surrounded by floating document cards, requirement status tags, and checkmarks"
    >
      {/* Far ambient geometric shapes (slowest parallax) */}
      <motion.div
        style={prefersReducedMotion ? undefined : { x: farX, y: farY }}
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [-8, 8, -8], rotate: [12, 20, 12] }
          }
          transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1 right-6 sm:right-12 h-24 w-24 sm:h-28 sm:w-28 rounded-[28px] bg-[#E9EFFF] border border-[#C9DAFB]"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [7, -9, 7], rotate: [-18, -10, -18] }
          }
          transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
          className="absolute bottom-6 left-2 sm:left-8 h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-[#FFB45C]/30"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [-6, 6, -6], scale: [1, 1.06, 1] }
          }
          transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="absolute top-1/2 -left-1 sm:left-2 h-14 w-14 rounded-2xl bg-[#A8DFC8]/45 rotate-12"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { rotate: [0, 360] }
          }
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          className="hidden sm:block absolute top-14 left-16 h-6 w-6 rounded-md border-2 border-[#2457E6]/35"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [4, -6, 4] }
          }
          transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute bottom-2 right-24 h-4 w-4 rounded-full bg-[#2457E6]/30"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { y: [-5, 5, -5] }
          }
          transition={{ duration: 6.9, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
          className="hidden sm:block absolute top-1/3 right-2 h-3.5 w-3.5 rounded-full bg-[#FFB45C]"
        />
        {/* Soft blue ground reflection shadow */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-20 w-[78%] rounded-full bg-[#2457E6]/10 blur-2xl" />
      </motion.div>

      {/* Interactive 3D perspective stage */}
      <motion.div
        className="preserve-3d relative w-[290px] sm:w-[388px] min-h-[410px] sm:min-h-[448px]"
        style={
          prefersReducedMotion
            ? { rotateX: 0, rotateY: 0 }
            : { rotateX: stageRotateX, rotateY: stageRotateY }
        }
      >
        {/* Layered paper backing sheet 3 (soft mint) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={enterTransition(0.05)}
          className="absolute inset-x-7 top-9 bottom-0 rounded-[26px] bg-[#EBF7F1] border border-[#BEE5D4] shadow-[0_18px_36px_-22px_rgba(30,107,79,0.2)]"
          style={{ transform: 'translateZ(-72px) translateX(28px) rotate(9deg)' }}
          aria-hidden="true"
        />

        {/* Layered paper backing sheet 2 (sky blue) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={enterTransition(0.1)}
          className="absolute inset-x-4 top-6 bottom-2 rounded-[26px] bg-[#EAF2FE] border border-[#CFE0FA] shadow-[0_22px_42px_-24px_rgba(38,54,74,0.16)]"
          style={{ transform: 'translateZ(-46px) translateX(16px) rotate(5deg)' }}
          aria-hidden="true"
        />

        {/* Layered paper backing sheet 1 (warm butter yellow) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={enterTransition(0.15)}
          className="absolute inset-x-2 top-3 bottom-3 rounded-[26px] bg-[#FEF6DA] border border-[#F2E0A2] shadow-[0_20px_38px_-22px_rgba(38,54,74,0.14)]"
          style={{ transform: 'translateZ(-24px) translateX(-14px) rotate(-4.5deg)' }}
          aria-hidden="true"
        />

        {/* Central 3D Project Brief Document */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
          transition={enterTransition(0.2)}
          className="relative z-10 rounded-[24px] bg-[#FFFFFF] border border-[#E2E6EC] p-5 sm:p-7 shadow-[0_30px_64px_-22px_rgba(38,54,74,0.22),0_12px_26px_-12px_rgba(36,87,230,0.12)]"
          style={{ transform: 'translateZ(0px)' }}
        >
          {/* Document Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F6] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2457E6] text-white shadow-[0_8px_18px_-8px_rgba(36,87,230,0.7)]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#66788D]">Project Brief</p>
                <p
                  className="text-[15px] sm:text-[16px] font-bold text-[#26364A] leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Clothing E-Commerce Store
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] font-medium text-[#2457E6] tabular-nums">
              01
            </span>
          </div>

          {/* Evidence-linked excerpt */}
          <div className="mt-4 rounded-xl bg-[#F8F7F2] border border-[#E8E6DC] p-3.5">
            <p className="text-[11px] font-semibold text-[#526478] mb-1.5 flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-[#2457E6]" />
              Evidence from request
            </p>
            <p className="text-[12px] sm:text-[13px] leading-relaxed text-[#26364A]">
              “I need a{' '}
              <span className="rounded bg-[#FFB45C]/35 px-1 font-medium text-[#26364A]">
                modern website
              </span>{' '}
              so customers can{' '}
              <span className="rounded bg-[#A8DFC8]/50 px-1 font-medium text-[#26364A]">
                browse products
              </span>{' '}
              and purchase online.”
            </p>
          </div>

          {/* Classified Requirement Status Rows */}
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl bg-[#EBF7F1] px-3 py-2.5 border border-[#A8DFC8]/70">
              <span className="flex items-center gap-2 text-[12px] font-semibold text-[#1E6B4F]">
                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                Product catalog browsing
              </span>
              <span className="text-[11px] font-semibold text-[#1E6B4F]">Confirmed</span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#FFF5E8] px-3 py-2.5 border border-[#FFB45C]/65">
              <span className="flex items-center gap-2 text-[12px] font-semibold text-[#8A4A00]">
                <AlertCircle className="h-3.5 w-3.5" />
                Visual style direction
              </span>
              <span className="text-[11px] font-semibold text-[#8A4A00]">Unclear</span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#EAF2FE] px-3 py-2.5 border border-[#BFD5FA]">
              <span className="flex items-center gap-2 text-[12px] font-semibold text-[#1B44BB]">
                <HelpCircle className="h-3.5 w-3.5" />
                Payment methods
              </span>
              <span className="text-[11px] font-semibold text-[#1B44BB]">Missing</span>
            </div>
          </div>

          {/* Document Footer Summary */}
          <div className="mt-4 flex items-center justify-between border-t border-[#EEF2F6] pt-3 text-[11px] text-[#526478]">
            <span>Sample preview</span>
            <span className="font-mono font-medium text-[#26364A] tabular-nums">
              4 confirmed · 4 unclear · 5 missing
            </span>
          </div>
        </motion.div>

        {/* Secondary Floating Card 1: Confirmed Tag Card (Top-Right, mid parallax) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(46px) rotate(4deg)' }
              : { x: midX, y: midY, transform: 'translateZ(46px) rotate(4deg)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, y: -16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={enterTransition(0.32)}
          className="absolute -top-6 -right-3 sm:-right-14 z-20"
        >
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [-5, 6, -5] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={prefersReducedMotion ? undefined : { y: -8, scale: 1.04 }}
            className="w-[164px] sm:w-[196px] rounded-2xl bg-[#FFFFFF] border border-[#A8DFC8] p-3.5 shadow-[0_20px_38px_-16px_rgba(30,107,79,0.28)] cursor-default"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#A8DFC8] text-[#1E6B4F]">
                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
              </span>
              <span className="text-[12px] font-bold text-[#1E6B4F]">Confirmed</span>
            </div>
            <p className="mt-2 text-[12px] leading-snug font-semibold text-[#26364A]">
              Mobile-ready shopping layout
            </p>
            <p className="mt-1 text-[10.5px] text-[#526478] truncate">
              “look great on phones”
            </p>
          </motion.div>
        </motion.div>

        {/* Secondary Floating Card 2: Client Note Mini Document (Top-Left, slower float) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(36px) rotate(-6deg)' }
              : { x: farX, y: farY, transform: 'translateZ(36px) rotate(-6deg)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, x: -20, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={enterTransition(0.4)}
          className="hidden sm:block absolute top-14 -left-16 z-20"
        >
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [4, -7, 4] }}
            transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
            className="w-[154px] rounded-2xl bg-[#FFFFFF] border border-[#DCE2EB] p-3 shadow-[0_18px_32px_-16px_rgba(38,54,74,0.2)] cursor-default"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2457E6]">
              <MessageSquareQuote className="h-3.5 w-3.5" />
              Client Note
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[#EEF2F6]" />
              <div className="h-1.5 w-4/5 rounded-full bg-[#FFB45C]/45" />
              <div className="h-1.5 w-3/5 rounded-full bg-[#A8DFC8]/65" />
            </div>
          </motion.div>
        </motion.div>

        {/* Secondary Floating Card 3: Unclear Requirement Card (Bottom-Left, near parallax) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(58px) rotate(-3.5deg)' }
              : { x: nearX, y: nearY, transform: 'translateZ(58px) rotate(-3.5deg)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={enterTransition(0.48)}
          className="absolute -bottom-7 -left-3 sm:-left-14 z-20"
        >
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [6, -6, 6] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.35 }}
            whileHover={prefersReducedMotion ? undefined : { y: -8, scale: 1.04 }}
            className="w-[170px] sm:w-[206px] rounded-2xl bg-[#FFFFFF] border border-[#FFB45C] p-3.5 shadow-[0_22px_40px_-16px_rgba(184,98,0,0.28)] cursor-default"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FFB45C]/35 text-[#8A4A00]">
                <AlertCircle className="h-3.5 w-3.5 stroke-[2.4]" />
              </span>
              <span className="text-[12px] font-bold text-[#8A4A00]">Unclear phrase</span>
            </div>
            <p className="mt-2 text-[12px] font-semibold leading-snug text-[#26364A]">
              “as soon as possible”
            </p>
            <p className="mt-1 text-[10.5px] text-[#526478]">
              Confirm target launch date
            </p>
          </motion.div>
        </motion.div>

        {/* Secondary Floating Card 4: Missing Question Badge (Bottom-Right, fastest near parallax) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(68px) rotate(5deg)' }
              : { x: nearX, y: midY, transform: 'translateZ(68px) rotate(5deg)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, x: 18, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={enterTransition(0.56)}
          className="hidden sm:block absolute bottom-10 -right-14 z-20"
        >
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [-5, 7, -5] }}
            transition={{ duration: 4.3, repeat: Infinity, ease: 'easeInOut', delay: 0.55 }}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
            className="w-[172px] rounded-2xl bg-[#2457E6] p-3.5 text-white shadow-[0_20px_38px_-12px_rgba(36,87,230,0.52)] cursor-default"
          >
            <p className="text-[10.5px] font-semibold text-white/80 flex items-center gap-1">
              <HelpCircle className="h-3 w-3" /> Missing info
            </p>
            <p className="mt-1.5 text-[12px] font-semibold leading-snug">
              Guest checkout or customer accounts?
            </p>
          </motion.div>
        </motion.div>

        {/* Floating Checkmark Disc (Top center-left) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(74px)' }
              : { x: nearX, y: farY, transform: 'translateZ(74px)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={enterTransition(0.62)}
          className="absolute -top-5 left-10 sm:left-14 z-30"
          aria-hidden="true"
        >
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [-4, 4, -4], rotate: [-4, 4, -4] }}
            transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#A8DFC8] text-[#1E6B4F] shadow-[0_12px_22px_-8px_rgba(30,107,79,0.4)] border-2 border-white"
          >
            <Check className="h-5 w-5 stroke-[3]" />
          </motion.div>
        </motion.div>

        {/* Floating Deliverables Mini Chip (Bottom center-right) */}
        <motion.div
          style={
            prefersReducedMotion
              ? { transform: 'translateZ(50px) rotate(-2deg)' }
              : { x: midX, y: nearY, transform: 'translateZ(50px) rotate(-2deg)' }
          }
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={enterTransition(0.68)}
          className="hidden sm:flex items-center gap-2 absolute -bottom-5 right-6 z-30 rounded-xl bg-white border border-[#CFE0FA] px-3 py-2 shadow-[0_16px_28px_-14px_rgba(36,87,230,0.28)]"
          aria-hidden="true"
        >
          <SquareCheckBig className="h-4 w-4 text-[#2457E6]" />
          <span className="text-[11.5px] font-bold text-[#26364A]">Checklist ready</span>
        </motion.div>

        {/* Animated Dashed Connector SVG */}
        <svg
          className="pointer-events-none hidden sm:block absolute -top-10 left-16 z-10 h-16 w-36 text-[#2457E6]/45"
          viewBox="0 0 150 70"
          fill="none"
          aria-hidden="true"
          style={{ transform: 'translateZ(26px)' }}
        >
          <motion.path
            d="M10 56 C 34 8, 92 6, 138 26"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="5 5"
            strokeLinecap="round"
            initial={prefersReducedMotion ? undefined : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.1, delay: 0.45, ease: 'easeOut' }}
          />
          <circle cx="138" cy="26" r="4" fill="#FFB45C" />
        </svg>
      </motion.div>
    </div>
  );
}
