import { AppRoute } from '../types/brief';
import { BriefDocumentSymbol } from './BrandLogo';

export type FooterModalTopic = 'documentation' | 'privacy' | 'terms';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onOpenTopic: (topic: FooterModalTopic) => void;
}

export function Footer({ onNavigate, onOpenTopic }: FooterProps) {
  return (
    <footer className="border-t border-[#E2E6EC] bg-[#FFFFFF] no-print">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Column (no circular R, no registered trademark symbol) */}
          <div className="lg:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-[#2457E6]"
              aria-label="BriefReady Home"
            >
              <BriefDocumentSymbol size="md" />
              <span
                className="text-[20px] font-bold tracking-[-0.03em] text-[#26364A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                BriefReady
              </span>
            </button>

            <p className="text-[14px] font-semibold text-[#26364A]">
              Turn vague project requests into clear, actionable briefs.
            </p>

            <p className="max-w-md text-[14px] leading-[1.68] text-[#526478]">
              BriefReady is an AI-powered requirement clarification platform that transforms vague client requests into structured, evidence-based project briefs.
            </p>
          </div>

          {/* Link Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-[13px] font-bold text-[#26364A]">Product</h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[#526478]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('features')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('how-it-works')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('workspace')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Workspace
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#26364A]">Resources</h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[#526478]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('help')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Help &amp; Support
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTopic('documentation')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Documentation
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('help')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#26364A]">Legal</h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[#526478]">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTopic('privacy')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenTopic('terms')}
                    className="hover:text-[#2457E6] transition-colors"
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[#EEF2F6] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13.5px] font-semibold text-[#26364A]">
              © 2026 BriefReady. All rights reserved.
            </p>
            <p className="text-[12.5px] text-[#66788D]">
              Built to bring clarity to every project.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#526478]">
            <a href="tel:7022688701" className="hover:text-[#2457E6] transition-colors tabular-nums">
              7022688701
            </a>
            <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
            <a
              href="mailto:cngowthamkumar@gmail.com"
              className="hover:text-[#2457E6] transition-colors"
            >
              cngowthamkumar@gmail.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
