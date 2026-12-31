import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  X,
  Home,
  LayoutDashboard,
  FolderOpen,
  Layers,
  Workflow,
  Settings,
  HelpCircle,
  LogIn,
  UserPlus,
  User,
  Pencil,
  LogOut,
  ChevronUp,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { AppRoute, SettingsTab } from '../types/brief';
import { UserProfile } from '../types/auth';
import { BrandLogo } from './BrandLogo';

interface SideDrawerProps {
  open: boolean;
  activeRoute: AppRoute;
  user: UserProfile | null;
  savedCount: number;
  onClose: () => void;
  onNavigate: (route: AppRoute, settingsTab?: SettingsTab) => void;
  onLogout: () => void;
}

const NAV_ITEMS: {
  route: AppRoute;
  label: string;
  icon: typeof Home;
  requiresAuth?: boolean;
}[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'workspace', label: 'Workspace', icon: LayoutDashboard, requiresAuth: true },
  { route: 'my-briefs', label: 'My Briefs', icon: FolderOpen, requiresAuth: true },
  { route: 'features', label: 'Features', icon: Layers },
  { route: 'how-it-works', label: 'How It Works', icon: Workflow },
  { route: 'settings', label: 'Settings', icon: Settings, requiresAuth: true },
  { route: 'help', label: 'Help & Support', icon: HelpCircle },
];

function getInitials(user: UserProfile): string {
  const parts = user.fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return user.email.slice(0, 2).toUpperCase();
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function SideDrawer({
  open,
  activeRoute,
  user,
  savedCount,
  onClose,
  onNavigate,
  onLogout,
}: SideDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setProfileMenuOpen(false);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const handleSelect = (route: AppRoute, settingsTab?: SettingsTab) => {
    setProfileMenuOpen(false);
    onNavigate(route, settingsTab);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="BriefReady navigation menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#26364A]/32 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.aside
            initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { x: 0, opacity: 0 } : { x: '-100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-[min(86vw,312px)] flex-col bg-[#FFFFFF] border-r border-[#E2E6EC] shadow-[20px_0_50px_-24px_rgba(38,54,74,0.22)]"
          >
            {/* Header */}
            <div className="flex h-[70px] items-center justify-between border-b border-[#EEF2F6] px-5">
              <BrandLogo onClick={() => handleSelect('home')} size="sm" />
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F8F7F2] text-[#26364A] hover:border-[#2457E6]/40 hover:text-[#2457E6] transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 overflow-y-auto px-3.5 py-5" aria-label="Main menu">
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.04em] text-[#66788D]">
                Navigation
              </p>
              <ul className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activeRoute === item.route ||
                    (item.route === 'my-briefs' && activeRoute === 'results');
                  const locked = Boolean(item.requiresAuth && !user);

                  return (
                    <li key={item.route}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.route)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex w-full h-12 sm:h-11 items-center justify-between gap-3 rounded-xl px-3.5 text-left text-[14.5px] font-semibold transition-all ${
                          isActive
                            ? 'bg-[#EAF2FE] text-[#2457E6]'
                            : 'text-[#26364A] hover:bg-[#F8F7F2] hover:text-[#2457E6]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              isActive ? 'text-[#2457E6]' : 'text-[#526478]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {locked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#8A98A9]" aria-label="Sign in required" />
                        ) : item.route === 'my-briefs' && savedCount > 0 ? (
                          <span className="font-mono text-[12px] font-medium text-[#2457E6] tabular-nums">
                            {savedCount}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Bottom Profile Section (NO fabricated accounts, NO circular R) */}
            <div className="border-t border-[#EEF2F6] bg-[#F8F7F2]/85 p-3.5">
              {user ? (
                <div className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {profileMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.16 }}
                        className="overflow-hidden"
                      >
                        <div className="mb-1.5 rounded-2xl border border-[#E2E6EC] bg-white p-1.5 shadow-[0_10px_22px_-16px_rgba(38,54,74,0.18)]">
                          <button
                            type="button"
                            onClick={() => handleSelect('settings', 'profile')}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#26364A] hover:bg-[#F8F7F2]"
                          >
                            <User className="h-4 w-4 text-[#526478]" />
                            View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelect('settings', 'profile')}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#26364A] hover:bg-[#F8F7F2]"
                          >
                            <Pencil className="h-4 w-4 text-[#526478]" />
                            Edit Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelect('settings', 'account')}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#26364A] hover:bg-[#F8F7F2]"
                          >
                            <Settings className="h-4 w-4 text-[#526478]" />
                            Account Settings
                          </button>
                          <div className="my-1 border-t border-[#EEF2F6]" />
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onLogout();
                              onClose();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#9F3A00] hover:bg-[#FFF5E8]"
                          >
                            <LogOut className="h-4 w-4" />
                            Logout
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-expanded={profileMenuOpen}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E2E6EC] bg-white p-2.5 text-left hover:border-[#BFD3FA] transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-full object-cover border border-[#E2E6EC]"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2457E6] text-[13px] font-bold text-white">
                          {getInitials(user)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-bold text-[#26364A]">
                          {user.fullName}
                        </span>
                        <span className="block truncate text-[12px] text-[#526478]">
                          @{user.username || user.email}
                        </span>
                      </span>
                    </span>
                    {profileMenuOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#526478]" />
                    ) : (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#526478]" />
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 px-1">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-[#66788D]">
                      <User className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#26364A]">Not signed in</p>
                      <p className="text-[11.5px] text-[#66788D] truncate">
                        Sign in to access saved briefs
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelect('login')}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-white text-[13px] font-semibold text-[#26364A] hover:border-[#2457E6]/40 hover:text-[#2457E6] transition-colors"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelect('signup')}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2457E6] text-[13px] font-semibold text-white hover:bg-[#1B44BB] transition-colors"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Sign Up
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
