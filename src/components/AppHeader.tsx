import { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import { AppRoute } from '../types/brief';
import { UserProfile } from '../types/auth';
import { BrandLogo } from './BrandLogo';

interface AppHeaderProps {
  activeRoute: AppRoute;
  user: UserProfile | null;
  onOpenDrawer: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function AppHeader({ activeRoute, user, onOpenDrawer, onNavigate }: AppHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isAuthPage =
    activeRoute === 'login' ||
    activeRoute === 'signup' ||
    activeRoute === 'forgot-password';

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 no-print ${
        scrolled
          ? 'bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2E6EC]'
          : 'bg-[#F8F7F2]/92 backdrop-blur-sm border-b border-[#E2E6EC]/70'
      }`}
    >
      <div className="mx-auto flex h-[70px] max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE2EB] bg-white text-[#26364A] hover:border-[#2457E6]/45 hover:text-[#2457E6] active:scale-[0.97] transition-all"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo onClick={() => onNavigate('home')} />
        </div>

        <nav
          className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#526478]"
          aria-label="Primary navigation"
        >
          {(
            [
              { route: 'home', label: 'Home' },
              { route: 'workspace', label: 'Workspace' },
              { route: 'my-briefs', label: 'My Briefs' },
              { route: 'features', label: 'Features' },
              { route: 'how-it-works', label: 'How It Works' },
            ] as { route: AppRoute; label: string }[]
          ).map((item) => {
            const active =
              activeRoute === item.route ||
              (item.route === 'my-briefs' && activeRoute === 'results');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'font-semibold text-[#2457E6]' : 'hover:text-[#2457E6]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#2457E6]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('workspace')}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#2457E6] px-4 sm:px-5 text-[14px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(36,87,230,0.62)] hover:bg-[#1B44BB] transition-all whitespace-nowrap shrink-0"
            >
              New Brief
            </button>
          ) : (
            <>
              {!isAuthPage && (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hidden sm:inline-flex h-10 items-center justify-center rounded-xl px-4 text-[14px] font-semibold text-[#26364A] hover:text-[#2457E6] transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate(activeRoute === 'signup' ? 'login' : 'signup')}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#2457E6] px-4 sm:px-5 text-[14px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(36,87,230,0.62)] hover:bg-[#1B44BB] transition-all whitespace-nowrap shrink-0"
              >
                {activeRoute === 'signup' ? 'Login' : 'Sign Up'}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
