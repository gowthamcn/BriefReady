/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  AnalysisResult,
  AppRoute,
  BriefVersionRecord,
  ClientClarificationResponse,
  DeliverableChecklistItem,
  FinalisedBriefData,
  ProjectBriefSections,
  SavedBriefRecord,
  SettingsTab,
} from './types/brief';
import { UserProfile } from './types/auth';
import { isBackendConfigured } from './services/apiConfig';
import { getCurrentSession, logoutSession } from './services/authService';
import { analyzeProjectRequest } from './services/analysisService';
import {
  finaliseUserBrief,
  getUserBrief,
  listUserBriefs,
  saveBriefRevision,
  softDeleteBrief,
  updateUserBrief,
} from './services/briefService';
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
import { AnalysisResults, SaveIndicatorState } from './components/AnalysisResults';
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

  // Brief persistence indicator & debounced PATCH timers
  const [saveState, setSaveState] = useState<SaveIndicatorState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const fetchedBriefVersionsRef = useRef<Set<string>>(new Set());
  const pendingPatchRef = useRef<{
    briefId: string;
    payload: {
      edited_brief?: ProjectBriefSections;
      checklist?: DeliverableChecklistItem[];
      clarification_responses?: ClientClarificationResponse[];
    };
  } | null>(null);

  const clearSessionAndRedirectToLogin = useCallback(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingPatchRef.current = null;
    fetchedBriefVersionsRef.current.clear();
    setUser(null);
    setBriefs([]);
    setTrashItems([]);
    setActiveRecordId(null);
    setPendingRequest('');
    setPendingResult(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setSaveState('idle');
    setSaveError(null);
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

  // Ensure full version history is fetched whenever active brief changes on results route
  useEffect(() => {
    if (!user || !activeRecordId || route !== 'results' || !isBackendConfigured()) return;
    const current = briefs.find((b) => b.id === activeRecordId);
    if (current?.versions && current.versions.length > 0) return;
    if (fetchedBriefVersionsRef.current.has(activeRecordId)) return;

    fetchedBriefVersionsRef.current.add(activeRecordId);
    let active = true;
    void (async () => {
      const res = await getUserBrief(activeRecordId);
      if (!active) return;
      if (res.status === 'unauthorized') {
        clearSessionAndRedirectToLogin();
        return;
      }
      if (res.status === 'ok' && res.data) {
        const fetched = res.data;
        setBriefs((prev) =>
          prev.map((rec) => (rec.id === fetched.id ? fetched : rec)),
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [user, activeRecordId, route, briefs, clearSessionAndRedirectToLogin]);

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

  const mergeBriefFromServer = useCallback((updatedRecord: SavedBriefRecord) => {
    setBriefs((prev) =>
      prev.map((rec) => (rec.id === updatedRecord.id ? updatedRecord : rec)),
    );
  }, []);

  const scheduleBriefPatch = useCallback(
    (
      briefId: string,
      patch: {
        edited_brief?: ProjectBriefSections;
        checklist?: DeliverableChecklistItem[];
        clarification_responses?: ClientClarificationResponse[];
      },
      delayMs = 450,
    ) => {
      if (!isBackendConfigured()) return;

      const existing = pendingPatchRef.current;
      const mergedPayload =
        existing && existing.briefId === briefId
          ? { ...existing.payload, ...patch }
          : { ...patch };

      pendingPatchRef.current = { briefId, payload: mergedPayload };
      setSaveState('saving');
      setSaveError(null);

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        const job = pendingPatchRef.current;
        pendingPatchRef.current = null;
        saveTimerRef.current = null;
        if (!job) return;

        void (async () => {
          const res = await updateUserBrief(job.briefId, job.payload);
          if (res.status === 'unauthorized') {
            clearSessionAndRedirectToLogin();
            return;
          }
          if (res.status === 'ok') {
            setSaveState('saved');
            setSaveError(null);
            if (res.data) {
              setBriefs((prev) =>
                prev.map((rec) =>
                  rec.id === job.briefId
                    ? {
                        ...rec,
                        status: res.data?.status ?? rec.status,
                        updated_at: res.data?.updated_at ?? rec.updated_at,
                        current_version: res.data?.current_version ?? rec.current_version,
                        version_count: res.data?.version_count ?? rec.version_count,
                      }
                    : rec,
                ),
              );
            }
          } else {
            setSaveState('error');
            setSaveError(res.message || 'Could not save latest changes.');
          }
        })();
      }, delayMs);
    },
    [clearSessionAndRedirectToLogin],
  );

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
      clarification_responses: [],
      finalised_brief: null,
      current_version: 1,
      version_count: 1,
    };

    setSaveState('saved');
    setSaveError(null);
    setBriefs((prev) => [newRecord, ...prev.filter((r) => r.id !== newRecord.id)]);
    setActiveRecordId(newRecord.id);
    setPendingResult(null);
    navigate('results');

    // Hydrate persisted SQLite brief record (including immutable Version 1 snapshot)
    void (async () => {
      const fetched = await getUserBrief(newRecord.id);
      if (fetched.status === 'ok' && fetched.data) {
        mergeBriefFromServer(fetched.data);
      }
    })();
  }, [pendingResult, user, navigate, mergeBriefFromServer]);

  const handleUpdateBrief = (updated: ProjectBriefSections) => {
    if (!activeRecordId) return;
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, edited_brief: updated, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    scheduleBriefPatch(activeRecordId, { edited_brief: updated }, 500);
  };

  const handleResetBrief = () => {
    if (!activeRecordId || !activeRecord) return;
    const original = { ...activeRecord.result.project_brief };
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, edited_brief: original, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    scheduleBriefPatch(activeRecordId, { edited_brief: original }, 120);
  };

  const handleUpdateChecklist = (updated: DeliverableChecklistItem[]) => {
    if (!activeRecordId) return;
    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, checklist: updated, updated_at: new Date().toISOString() }
          : rec,
      ),
    );
    scheduleBriefPatch(activeRecordId, { checklist: updated }, 200);
  };

  const handleUpsertClarificationResponse = (response: ClientClarificationResponse) => {
    if (!activeRecordId || !activeRecord) return;
    const current = activeRecord.clarification_responses ?? [];
    const idx = current.findIndex((r) => r.question_id === response.question_id);
    const updated =
      idx === -1
        ? [...current, response]
        : current.map((r, i) => (i === idx ? response : r));

    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? {
              ...rec,
              clarification_responses: updated,
              updated_at: new Date().toISOString(),
            }
          : rec,
      ),
    );
    scheduleBriefPatch(activeRecordId, { clarification_responses: updated }, 450);
  };

  const handleApplyConfirmedToBrief = () => {
    if (!activeRecordId || !activeRecord) return;
    const confirmedAdditions = (activeRecord.clarification_responses ?? [])
      .filter((r) => r.status === 'confirmed_client' && r.client_response.trim().length > 0)
      .map((r) => `- ${r.client_response.trim()} (Confirmed by client for: ${r.original_question})`);

    if (confirmedAdditions.length === 0) return;

    const currentBrief = activeRecord.edited_brief ?? activeRecord.result.project_brief;
    const header = '\n\nClient-Confirmed Clarifications:\n';
    const baseScope = currentBrief.confirmed_scope.trim();
    const additionsToAppend = confirmedAdditions.filter((line) => !baseScope.includes(line));
    if (additionsToAppend.length === 0) return;

    const nextScope = `${baseScope}${header}${additionsToAppend.join('\n')}`.trim();
    handleUpdateBrief({ ...currentBrief, confirmed_scope: nextScope });
  };

  const handleSaveRevision = async (label?: string): Promise<boolean> => {
    if (!activeRecordId || !activeRecord) return false;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingPatchRef.current = null;
    setSaveState('saving');
    setSaveError(null);

    const res = await saveBriefRevision(activeRecordId, {
      label,
      edited_brief: activeRecord.edited_brief ?? activeRecord.result.project_brief,
      checklist: activeRecord.checklist ?? activeRecord.result.deliverables_checklist,
      clarification_responses: activeRecord.clarification_responses ?? [],
    });

    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return false;
    }
    if (res.status === 'ok' && res.data) {
      mergeBriefFromServer(res.data);
      setSaveState('saved');
      return true;
    }

    setSaveState('error');
    setSaveError(res.message || 'Could not save revision.');
    return false;
  };

  const handleFinaliseBrief = async (
    payload: Omit<
      FinalisedBriefData,
      'finalised_at' | 'version_number' | 'unresolved_count_at_finalisation'
    >,
  ): Promise<boolean> => {
    if (!activeRecordId || !activeRecord) return false;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingPatchRef.current = null;
    setSaveState('saving');
    setSaveError(null);

    const res = await finaliseUserBrief(activeRecordId, {
      edited_brief: activeRecord.edited_brief ?? activeRecord.result.project_brief,
      checklist: activeRecord.checklist ?? activeRecord.result.deliverables_checklist,
      clarification_responses: activeRecord.clarification_responses ?? [],
      finalised_brief: payload,
    });

    if (res.status === 'unauthorized') {
      clearSessionAndRedirectToLogin();
      return false;
    }
    if (res.status === 'ok' && res.data) {
      mergeBriefFromServer(res.data);
      setSaveState('saved');
      return true;
    }

    setSaveState('error');
    setSaveError(res.message || 'Could not finalise project brief.');
    return false;
  };

  const handleRestoreVersion = (version: BriefVersionRecord) => {
    if (!activeRecordId) return;
    const restoredBrief = { ...version.brief_snapshot };
    const restoredChecklist = version.checklist_snapshot.map((c) => ({ ...c }));
    const restoredResponses = version.responses_snapshot.map((r) => ({ ...r }));

    setBriefs((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? {
              ...rec,
              edited_brief: restoredBrief,
              checklist: restoredChecklist,
              clarification_responses: restoredResponses,
              updated_at: new Date().toISOString(),
            }
          : rec,
      ),
    );
    scheduleBriefPatch(
      activeRecordId,
      {
        edited_brief: restoredBrief,
        checklist: restoredChecklist,
        clarification_responses: restoredResponses,
      },
      120,
    );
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
                    setSaveState('idle');
                    setSaveError(null);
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
                  status={activeRecord.status ?? 'Draft'}
                  versionNumber={activeRecord.current_version ?? activeRecord.version_count ?? 1}
                  versions={activeRecord.versions ?? []}
                  clarificationResponses={activeRecord.clarification_responses ?? []}
                  finalisedBrief={activeRecord.finalised_brief ?? null}
                  saveState={saveState}
                  saveError={saveError}
                  onUpdateBrief={handleUpdateBrief}
                  onResetBrief={handleResetBrief}
                  onUpdateChecklist={handleUpdateChecklist}
                  onUpsertClarificationResponse={handleUpsertClarificationResponse}
                  onApplyConfirmedToBrief={handleApplyConfirmedToBrief}
                  onSaveRevision={handleSaveRevision}
                  onFinaliseBrief={handleFinaliseBrief}
                  onRestoreVersion={handleRestoreVersion}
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
