/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  AnalysisResult,
  AppRoute,
  DeliverableChecklistItem,
  ProjectBriefSections,
  SavedBriefRecord,
  SettingsTab,
} from './types/brief';
import { UserProfile } from './types/auth';
import { isBackendConfigured } from './services/apiConfig';
import { getCurrentSession, logoutSession } from './services/authService';
import { analyzeProjectRequest } from './services/analysisService';
import { listUserBriefs, softDeleteBrief, updateUserBrief } from './services/briefService';
import {
  emptyTrash,
  listTrashBriefs,
  permanentlyDeleteBrief,
  restoreBriefFromTrash,
} from './services/trashService';
import { AppHeader } from './components/AppHeader';
import { SideDrawer } from './components/SideDrawer';
import { Footer, FooterModalTopic } from './components/Footer';
import { FooterTopicModal } from './components/FooterTopicModal';
import { BrandLogo } from './components/BrandLogo';
import { HomePage } from './components/HomePage';
import { FeaturesPage } from './components/FeaturesPage';
import { HowItWorksPage } from './components/HowItWorksPage';
import { MyBriefsPage } from './components/MyBriefsPage';
import { RequestInput } from './components/RequestInput';
import { AnalysisProgress } from './components/AnalysisProgress';
import { AnalysisResults } from './components/AnalysisResults';
import { AuthPage } from './components/AuthPage';
import { SettingsPage } from './components/SettingsPage';
import { HelpSupportPage } from './components/HelpSupportPage';

const HASH_TO_ROUTE: Record<string, AppRoute> = {
  '': 'home',
  '/': 'home',
  '/home': 'home',
  '/workspace': 'workspace',
  '/my-briefs': 'my-briefs',
  '/features': 'features',
  '/how-it-works': 'how-it-works',
  '/login': 'login',
  '/signup': 'signup',
  '/forgot-password': 'forgot-password',
  '/settings': 'settings',
  '/help': 'help',
  '/results': 'results',
};

const ROUTE_TO_HASH: Record<AppRoute, string> = {
  home: '#/',
  workspace: '#/workspace',
  'my-briefs': '#/my-briefs',
  features: '#/features',
  'how-it-works': '#/how-it-works',
  login: '#/login',
  signup: '#/signup',
  'forgot-password': '#/forgot-password',
  settings: '#/settings',
  help: '#/help',
  results: '#/results',
};

const PUBLIC_ROUTES = new Set<AppRoute>(['login', 'signup', 'forgot-password']);

function readRouteFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  return HASH_TO_ROUTE[raw] ?? 'home';
}

function replaceHash(targetRoute: AppRoute) {
  const targetHash = ROUTE_TO_HASH[targetRoute];
  if (window.location.hash !== targetHash) {
    window.history.replaceState(null, '', targetHash);
  }
}

export default function App() {
  const systemReducedMotion = useReducedMotion();
  const [reducedMotionPref, setReducedMotionPref] = useState<boolean>(false);
  const effectiveReducedMotion = Boolean(systemReducedMotion || reducedMotionPref);

  // Session held strictly in React memory (HttpOnly cookies managed by the server)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(() => isBackendConfigured());

  // Always start on Login when unauthenticated unless already on Sign Up / Forgot Password
  const [route, setRoute] = useState<AppRoute>(() => {
    const initial = readRouteFromHash();
    return PUBLIC_ROUTES.has(initial) ? initial : 'login';
  });

  const [settingsTab, setSettingsTab] = useState<SettingsTab>('account');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [footerTopic, setFooterTopic] = useState<FooterModalTopic | null>(null);

  // Briefs & Trash populated strictly from authenticated API responses
  const [briefs, setBriefs] = useState<SavedBriefRecord[]>([]);
  const [trashItems, setTrashItems] = useState<SavedBriefRecord[]>([]);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  // Analysis request flow
  const [pendingRequest, setPendingRequest] = useState<string>('');
  const [pendingResult, setPendingResult] = useState<AnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const clearSessionAndRedirectToLogin = useCallback(() => {
    setUser(null);
    setBriefs([]);
    setTrashItems([]);
    setActiveRecordId(null);
    setPendingRequest('');
    setPendingResult(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setDrawerOpen(false);
    setFooterTopic(null);
    setRoute('login');
    replaceHash('login');
  }, []);

  // Verify existing server session cookie on initial load
  useEffect(() => {
    if (!isBackendConfigured()) {
      setCheckingSession(false);
      return;
    }

    let active = true;
    void (async () => {
      const sessionRes = await getCurrentSession();
      if (!active) return;

      if (sessionRes.status === 'ok' && sessionRes.data) {
        const requested = readRouteFromHash();
        setUser(sessionRes.data);
        const nextRoute = PUBLIC_ROUTES.has(requested) ? 'home' : requested;
        setRoute(nextRoute);
        replaceHash(nextRoute);
      } else {
        const requested = readRouteFromHash();
        setUser(null);
        const nextRoute = PUBLIC_ROUTES.has(requested) ? requested : 'login';
        setRoute(nextRoute);
        replaceHash(nextRoute);
      }
      setCheckingSession(false);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Enforce strict login-first URL guarding whenever auth state or route changes
  useEffect(() => {
    if (checkingSession) return;
    if (!user && !PUBLIC_ROUTES.has(route)) {
      setDrawerOpen(false);
      setFooterTopic(null);
      setRoute('login');
      replaceHash('login');
    } else if (!user && PUBLIC_ROUTES.has(route)) {
      setDrawerOpen(false);
      setFooterTopic(null);
      replaceHash(route);
    }
  }, [checkingSession, user, route]);

  // Load authenticated user's briefs and trash whenever session changes
  useEffect(() => {
    if (!user || !isBackendConfigured()) {
      setBriefs([]);
      setTrashItems([]);
      setActiveRecordId(null);
      return;
    }

    let active = true;
    void (async () => {
      const [briefsRes, trashRes] = await Promise.all([
        listUserBriefs(),
        listTrashBriefs(),
      ]);
      if (!active) return;

      if (briefsRes.status === 'unauthorized' || trashRes.status === 'unauthorized') {
        clearSessionAndRedirectToLogin();
        return;
      }

      if (briefsRes.status === 'ok' && briefsRes.data) {
        setBriefs(briefsRes.data);
      }
      if (trashRes.status === 'ok' && trashRes.data) {
        setTrashItems(trashRes.data);
      }
    })();

    return () => {
      active = false;
    };
  }, [user, clearSessionAndRedirectToLogin]);

  // Guard manual hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const requested = readRouteFromHash();
      setIsAnalyzing(false);

      if (!user && !PUBLIC_ROUTES.has(requested)) {
        setDrawerOpen(false);
        setRoute('login');
        replaceHash('login');
        return;
      }

      if (user && PUBLIC_ROUTES.has(requested)) {
        setRoute('home');
        replaceHash('home');
        return;
      }

      setRoute(requested);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route, isAnalyzing]);

  const navigate = useCallback(
    (nextRoute: AppRoute, nextSettingsTab?: SettingsTab) => {
      setIsAnalyzing(false);
      setAnalysisError(null);
      setDrawerOpen(false);

      if (!user && !PUBLIC_ROUTES.has(nextRoute)) {
        setRoute('login');
        replaceHash('login');
        return;
      }

      if (user && PUBLIC_ROUTES.has(nextRoute)) {
        setRoute('home');
        replaceHash('home');
        return;
      }

      if (nextSettingsTab) {
        setSettingsTab(nextSettingsTab);
      }
      setRoute(nextRoute);
      const targetHash = ROUTE_TO_HASH[nextRoute];
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    },
    [user],
  );

  const handleAuthenticated = useCallback((authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setDrawerOpen(false);
    setRoute('home');
    replaceHash('home');
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutSession();
    clearSessionAndRedirectToLogin();
  }, [clearSessionAndRedirectToLogin]);

  const activeRecord = briefs.find((r) => r.id === activeRecordId) ?? null;

  const handleStartAnalysis = async (requestText: string) => {
    if (!user) {
      clearSessionAndRedirectToLogin();
      return;
    }

    setPendingRequest(requestText);
    setAnalysisError(null);
    setPendingResult(null);

    if (!isBackendConfigured()) {
      const res = await analyzeProjectRequest(requestText);
      setAnalysisError(res.message);
      return;
    }

    setIsAnalyzing(true);
    const res = await analyzeProjectRequest(requestText);
    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return;
    }
    if (res.status === 'ok' && res.data) {
      setPendingResult(res.data);
      return;
    }

    setIsAnalyzing(false);
    setAnalysisError(res.message);
  };

  const handleAnalysisComplete = useCallback(() => {
    setIsAnalyzing(false);
    if (!pendingResult || !user) return;

    const newRecord: SavedBriefRecord = {
      id: pendingResult.id,
      owner_id: user.id,
      title: pendingResult.project_overview.title,
      status: 'Draft',
      created_at: pendingResult.created_at,
      updated_at: pendingResult.created_at,
      is_deleted: false,
      result: pendingResult,
      edited_brief: { ...pendingResult.project_brief },
      checklist: pendingResult.deliverables_checklist.map((item) => ({ ...item })),
    };

    setBriefs((prev) => [newRecord, ...prev]);
    setActiveRecordId(newRecord.id);
    setPendingResult(null);
    navigate('results');
  }, [pendingResult, user, navigate]);

  const handleUpdateBrief = async (updated: ProjectBriefSections) => {
    if (!activeRecordId) return;
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, edited_brief: updated, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    const res = await updateUserBrief(activeRecordId, { edited_brief: updated });
    if (res.status === 'unauthorized') clearSessionAndRedirectToLogin();
  };

  const handleResetBrief = async () => {
    if (!activeRecordId || !activeRecord) return;
    const original = { ...activeRecord.result.project_brief };
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, edited_brief: original, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    const res = await updateUserBrief(activeRecordId, { edited_brief: original });
    if (res.status === 'unauthorized') clearSessionAndRedirectToLogin();
  };

  const handleUpdateChecklist = async (updated: DeliverableChecklistItem[]) => {
    if (!activeRecordId) return;
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, checklist: updated, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    const res = await updateUserBrief(activeRecordId, { checklist: updated });
    if (res.status === 'unauthorized') clearSessionAndRedirectToLogin();
  };

  const handleSoftDelete = async (id: string) => {
    const res = await softDeleteBrief(id);
    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return;
    }
    if (res.status !== 'ok') return;

    const target = briefs.find((b) => b.id === id);
    if (!target) return;

    setBriefs((prev) => prev.filter((b) => b.id !== id));
    setTrashItems((prev) => [
      {
        ...target,
        is_deleted: true,
        deleted_at: res.data?.deleted_at ?? new Date().toISOString(),
      },
      ...prev,
    ]);
    if (activeRecordId === id) {
      setActiveRecordId(null);
    }
  };

  const handleRestoreBrief = async (id: string) => {
    const res = await restoreBriefFromTrash(id);
    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return;
    }
    if (res.status !== 'ok') return;

    const target = trashItems.find((b) => b.id === id);
    if (!target) return;

    setTrashItems((prev) => prev.filter((b) => b.id !== id));
    setBriefs((prev) => [
      res.data ?? { ...target, is_deleted: false, deleted_at: null },
      ...prev,
    ]);
  };

  const handlePermanentDelete = async (id: string) => {
    const res = await permanentlyDeleteBrief(id);
    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return;
    }
    if (res.status !== 'ok') return;
    setTrashItems((prev) => prev.filter((b) => b.id !== id));
  };

  const handleEmptyTrash = async () => {
    const res = await emptyTrash();
    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return;
    }
    if (res.status !== 'ok') return;
    setTrashItems([]);
  };

  const pageTransition = effectiveReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const };

  // Session verification gate — prevents flashing any protected or login screen
  if (checkingSession) {
    return (
      <MotionConfig reducedMotion={reducedMotionPref ? 'always' : 'user'}>
        <div className="min-h-screen bg-[#F8F7F2] text-[#26364A] flex flex-col items-center justify-center gap-4 px-5">
          <BrandLogo size="md" />
          <p className="text-[14px] font-medium text-[#526478]">Checking your session…</p>
        </div>
      </MotionConfig>
    );
  }

  // Strict Login-First Boundary: NO header, NO hamburger menu, NO sidebar, NO footer, NO Home page
  if (!user) {
    const authMode: 'login' | 'signup' | 'forgot-password' = PUBLIC_ROUTES.has(route)
      ? (route as 'login' | 'signup' | 'forgot-password')
      : 'login';

    return (
      <MotionConfig reducedMotion={reducedMotionPref ? 'always' : 'user'}>
        <main className="min-h-screen bg-[#F8F7F2] text-[#26364A]">
          <AnimatePresence mode="wait">
            <motion.div
              key={authMode}
              initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={pageTransition}
            >
              <AuthPage
                mode={authMode}
                onNavigate={navigate}
                onAuthenticated={handleAuthenticated}
              />
            </motion.div>
          </AnimatePresence>
        </main>
      </MotionConfig>
    );
  }

  // Authenticated Application Shell
  return (
    <MotionConfig reducedMotion={reducedMotionPref ? 'always' : 'user'}>
      <div className="min-h-screen bg-[#F8F7F2] text-[#26364A] flex flex-col">
        <AppHeader
          activeRoute={route}
          user={user}
          onOpenDrawer={() => setDrawerOpen(true)}
          onNavigate={navigate}
        />

        <SideDrawer
          open={drawerOpen}
          activeRoute={route}
          user={user}
          savedCount={briefs.length}
          onClose={() => setDrawerOpen(false)}
          onNavigate={navigate}
          onLogout={() => void handleLogout()}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={isAnalyzing ? 'analyzing' : route}
              initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={pageTransition}
            >
              {isAnalyzing ? (
                <AnalysisProgress
                  requestPreview={pendingRequest}
                  isResultReady={Boolean(pendingResult)}
                  onComplete={handleAnalysisComplete}
                />
              ) : route === 'workspace' ? (
                <RequestInput
                  initialValue={pendingRequest}
                  analysisError={analysisError}
                  onSubmitAnalysis={(text) => void handleStartAnalysis(text)}
                />
              ) : route === 'my-briefs' ? (
                <MyBriefsPage
                  records={briefs}
                  onCreateNew={() => {
                    setPendingRequest('');
                    navigate('workspace');
                  }}
                  onOpenRecord={(record) => {
                    setActiveRecordId(record.id);
                    navigate('results');
                  }}
                  onSoftDeleteRecord={(id) => void handleSoftDelete(id)}
                  onOpenTrash={() => navigate('settings', 'privacy')}
                />
              ) : route === 'features' ? (
                <FeaturesPage onNavigate={navigate} />
              ) : route === 'how-it-works' ? (
                <HowItWorksPage onNavigate={navigate} />
              ) : route === 'help' ? (
                <HelpSupportPage />
              ) : route === 'settings' ? (
                <SettingsPage
                  activeTab={settingsTab}
                  onChangeTab={setSettingsTab}
                  user={user}
                  onUpdateUserLocal={setUser}
                  briefCount={briefs.length}
                  trashItems={trashItems}
                  onRestoreBrief={(id) => void handleRestoreBrief(id)}
                  onPermanentDeleteBrief={(id) => void handlePermanentDelete(id)}
                  onEmptyTrash={() => void handleEmptyTrash()}
                  reducedMotionPref={reducedMotionPref}
                  onToggleReducedMotion={setReducedMotionPref}
                  onNavigate={navigate}
                  onLogout={() => void handleLogout()}
                />
              ) : route === 'results' && activeRecord ? (
                <AnalysisResults
                  result={activeRecord.result}
                  editedBrief={activeRecord.edited_brief ?? activeRecord.result.project_brief}
                  checklist={activeRecord.checklist ?? activeRecord.result.deliverables_checklist}
                  onUpdateBrief={(u) => void handleUpdateBrief(u)}
                  onResetBrief={() => void handleResetBrief()}
                  onUpdateChecklist={(u) => void handleUpdateChecklist(u)}
                  onBackToWorkspace={() => navigate('my-briefs')}
                  onStartNewAnalysis={() => {
                    setPendingRequest('');
                    navigate('workspace');
                  }}
                />
              ) : (
                <HomePage onNavigate={navigate} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={navigate} onOpenTopic={(topic) => setFooterTopic(topic)} />
      </div>

      <FooterTopicModal topic={footerTopic} onClose={() => setFooterTopic(null)} />
    </MotionConfig>
  );
}
