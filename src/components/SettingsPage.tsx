import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  UserCircle2,
  User,
  ShieldCheck,
  Bell,
  Sun,
  Database,
  LogOut,
  Trash2,
  Pencil,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  MonitorSmartphone,
} from 'lucide-react';
import { AppRoute, SavedBriefRecord, SettingsTab } from '../types/brief';
import {
  evaluatePasswordStrength,
  NotificationPreferences,
  UserProfile,
} from '../types/auth';
import {
  changePassword,
  deleteAccount,
  logoutAllSessions,
} from '../services/authService';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  updateUserProfile,
  uploadProfilePhoto,
} from '../services/profileService';
import { PasswordInput } from './PasswordInput';
import { TrashPanel } from './TrashPanel';

interface SettingsPageProps {
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
  user: UserProfile;
  onUpdateUserLocal: (user: UserProfile) => void;
  briefCount: number;
  trashItems: SavedBriefRecord[];
  onRestoreBrief: (id: string) => void;
  onPermanentDeleteBrief: (id: string) => void;
  onEmptyTrash: () => void;
  reducedMotionPref: boolean;
  onToggleReducedMotion: (next: boolean) => void;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

const TABS: { id: SettingsTab; label: string; icon: typeof User }[] = [
  { id: 'account', label: 'Account Settings', icon: UserCircle2 },
  { id: 'profile', label: 'Profile Settings', icon: User },
  { id: 'security', label: 'Security Settings', icon: ShieldCheck },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Sun },
  { id: 'privacy', label: 'Data & Privacy', icon: Database },
  { id: 'management', label: 'Account Management', icon: Trash2 },
];

export function SettingsPage({
  activeTab,
  onChangeTab,
  user,
  onUpdateUserLocal,
  briefCount,
  trashItems,
  onRestoreBrief,
  onPermanentDeleteBrief,
  onEmptyTrash,
  reducedMotionPref,
  onToggleReducedMotion,
  onNavigate,
  onLogout,
}: SettingsPageProps) {
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning' | 'error'; text: string } | null>(null);

  // Profile Editing
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName,
    username: user.username,
    phone: user.phone,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password Change
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>({
    emailNotifications: true,
    accountNotifications: true,
    briefNotifications: true,
    securityNotifications: true,
  });
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [savingNotifs, setSavingNotifs] = useState(false);

  useEffect(() => {
    if (activeTab !== 'notifications') return;
    let cancelled = false;
    setLoadingNotifs(true);
    void getNotificationPreferences().then((res) => {
      if (cancelled) return;
      setLoadingNotifs(false);
      if (res.status === 'ok' && res.data) {
        setNotifPrefs(res.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  // Destructive confirms
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (profileForm.fullName.trim().length < 2) {
      setFeedback({ tone: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,24}$/.test(profileForm.username.trim())) {
      setFeedback({
        tone: 'error',
        text: 'Username must be 3–24 characters (letters, numbers, dots, underscores, hyphens).',
      });
      return;
    }

    setSavingProfile(true);
    const res = await updateUserProfile(profileForm);
    setSavingProfile(false);

    if (res.status === 'ok' && res.data) {
      onUpdateUserLocal(res.data);
      setEditingProfile(false);
      setFeedback({ tone: 'success', text: res.message });
      return;
    }

    setFeedback({
      tone: res.status === 'not_configured' ? 'warning' : 'error',
      text: res.message,
    });
  };

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    const res = await uploadProfilePhoto(file);
    if (res.status === 'ok' && res.data?.avatarUrl) {
      onUpdateUserLocal({ ...user, avatarUrl: res.data.avatarUrl });
      setFeedback({ tone: 'success', text: res.message });
    } else {
      setFeedback({
        tone: res.status === 'not_configured' ? 'warning' : 'error',
        text: res.message,
      });
    }
    event.target.value = '';
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!currentPwd) {
      setFeedback({ tone: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (!evaluatePasswordStrength(newPwd).isValid) {
      setFeedback({ tone: 'error', text: 'New password must meet all five strength rules.' });
      return;
    }
    if (newPwd !== confirmPwd) {
      setFeedback({ tone: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setSavingPwd(true);
    const res = await changePassword({ currentPassword: currentPwd, newPassword: newPwd });
    setSavingPwd(false);

    if (res.status === 'ok') {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setFeedback({ tone: 'success', text: res.message });
      return;
    }

    setFeedback({
      tone: res.status === 'not_configured' ? 'warning' : 'error',
      text: res.message,
    });
  };

  const handleSaveNotifications = async () => {
    setFeedback(null);
    setSavingNotifs(true);
    const res = await updateNotificationPreferences(notifPrefs);
    setSavingNotifs(false);
    setFeedback({
      tone: res.status === 'ok' ? 'success' : res.status === 'not_configured' ? 'warning' : 'error',
      text: res.message,
    });
  };

  const handleLogoutAll = async () => {
    setFeedback(null);
    const res = await logoutAllSessions();
    setConfirmLogoutAll(false);
    if (res.status === 'ok') {
      onLogout();
      return;
    }
    setFeedback({
      tone: res.status === 'not_configured' ? 'warning' : 'error',
      text: res.message,
    });
  };

  const handleDeleteAccount = async () => {
    setFeedback(null);
    if (!deletePassword) {
      setFeedback({ tone: 'error', text: 'Please confirm your password before deleting your account.' });
      return;
    }
    const res = await deleteAccount(deletePassword);
    if (res.status === 'ok') {
      onLogout();
      return;
    }
    setConfirmDeleteAccount(false);
    setDeletePassword('');
    setFeedback({
      tone: res.status === 'not_configured' ? 'warning' : 'error',
      text: res.message,
    });
  };

  const switchTab = (tab: SettingsTab) => {
    setFeedback(null);
    onChangeTab(tab);
  };

  return (
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-10 sm:py-14">
      <div>
        <p className="text-[13px] font-semibold text-[#2457E6]">Settings</p>
        <h1
          className="mt-1.5 text-[clamp(2rem,3.4vw,2.65rem)] font-extrabold tracking-[-0.025em] text-[#26364A]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Account &amp; Application Settings
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#526478]">
          Manage your account, profile details, security controls, notifications, appearance, saved data, and Trash.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Settings Navigation Sidebar */}
        <nav
          className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0"
          aria-label="Settings sections"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EAF2FE] text-[#2457E6]'
                    : 'text-[#526478] hover:bg-white hover:text-[#26364A]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.id === 'privacy' && trashItems.length > 0 && (
                  <span className="ml-auto font-mono text-[11.5px] text-[#8A4A00] tabular-nums">
                    {trashItems.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Settings Panel */}
        <div className="lg:col-span-9 rounded-[26px] bg-white border border-[#E2E6EC] p-6 sm:p-8 shadow-[0_14px_34px_-22px_rgba(38,54,74,0.14)] space-y-6">
          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13.5px] font-medium ${
                feedback.tone === 'success'
                  ? 'bg-[#EBF7F1] border-[#A8DFC8] text-[#1E6B4F]'
                  : feedback.tone === 'warning'
                    ? 'bg-[#FFF5E8] border-[#FFB45C] text-[#8A4A00]'
                    : 'bg-[#FFF5E8] border-[#D97706] text-[#8A4A00]'
              }`}
            >
              {feedback.tone === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* A. ACCOUNT SETTINGS */}
          {activeTab === 'account' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Account Settings</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  Review core account credentials and email verification status.
                </p>
              </div>

              <dl className="divide-y divide-[#EEF2F6] text-[14px]">
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-[#526478]">Email address</dt>
                  <dd className="font-semibold text-[#26364A] break-all">{user.email}</dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-[#526478]">Username</dt>
                  <dd className="font-semibold text-[#26364A]">@{user.username}</dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-[#526478]">Account verification status</dt>
                  <dd
                    className={`font-bold ${
                      user.emailVerified ? 'text-[#1E6B4F]' : 'text-[#8A4A00]'
                    }`}
                  >
                    {user.emailVerified ? 'Verified via Email OTP' : 'Verification pending'}
                  </dd>
                </div>
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <dt className="text-[#526478]">Password</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => switchTab('security')}
                      className="font-semibold text-[#2457E6] hover:underline"
                    >
                      Change password
                    </button>
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {/* B. PROFILE SETTINGS */}
          {activeTab === 'profile' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-[21px] font-bold text-[#26364A]">Profile Settings</h2>
                  <p className="mt-1 text-[14px] text-[#526478]">
                    Update your name, username, phone number, and profile photo.
                  </p>
                </div>

                {!editingProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileForm({
                        fullName: user.fullName,
                        username: user.username,
                        phone: user.phone,
                      });
                      setEditingProfile(true);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2] px-4 text-[13.5px] font-semibold text-[#26364A] hover:border-[#2457E6]/45 hover:text-[#2457E6]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Profile
                  </button>
                )}
              </div>

              {/* Profile Photo */}
              <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#F8F7F2] border border-[#E8E6DC] p-4">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-full object-cover border border-[#E2E6EC]"
                  />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2457E6] text-[20px] font-bold text-white">
                    {user.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join('')
                      .toUpperCase() || 'U'}
                  </span>
                )}
                <div className="space-y-1.5">
                  <p className="text-[14px] font-bold text-[#26364A]">Profile photo</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8DEE7] bg-white px-3 text-[12.5px] font-semibold text-[#26364A] hover:border-[#2457E6]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload photo
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pf-name" className="block text-[13px] font-semibold text-[#26364A] mb-1.5">
                      Full name
                    </label>
                    <input
                      id="pf-name"
                      type="text"
                      disabled={!editingProfile}
                      value={editingProfile ? profileForm.fullName : user.fullName}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/60 px-3.5 text-[14px] text-[#26364A] disabled:opacity-75 focus:bg-white focus:border-[#2457E6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-username" className="block text-[13px] font-semibold text-[#26364A] mb-1.5">
                      Username
                    </label>
                    <input
                      id="pf-username"
                      type="text"
                      disabled={!editingProfile}
                      value={editingProfile ? profileForm.username : user.username}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, username: e.target.value }))
                      }
                      className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/60 px-3.5 text-[14px] text-[#26364A] disabled:opacity-75 focus:bg-white focus:border-[#2457E6] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pf-phone" className="block text-[13px] font-semibold text-[#26364A] mb-1.5">
                    Phone number
                  </label>
                  <input
                    id="pf-phone"
                    type="tel"
                    disabled={!editingProfile}
                    value={editingProfile ? profileForm.phone : user.phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#D8DEE7] bg-[#F8F7F2]/60 px-3.5 text-[14px] text-[#26364A] disabled:opacity-75 focus:bg-white focus:border-[#2457E6] focus:outline-none"
                  />
                </div>

                {editingProfile && (
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex h-11 items-center rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProfile(false);
                        setFeedback(null);
                      }}
                      className="inline-flex h-11 items-center rounded-xl border border-[#D8DEE7] bg-white px-5 text-[14px] font-semibold text-[#526478] hover:text-[#26364A]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </form>
            </section>
          )}

          {/* C. SECURITY SETTINGS */}
          {activeTab === 'security' && (
            <section className="space-y-8">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Security Settings</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  Update your password and manage active account sessions.
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4 border-b border-[#EEF2F6] pb-7">
                <h3 className="text-[16px] font-bold text-[#26364A]">Change password</h3>
                <PasswordInput
                  id="sec-current-pwd"
                  label="Current password"
                  value={currentPwd}
                  onChange={setCurrentPwd}
                  autoComplete="current-password"
                />
                <PasswordInput
                  id="sec-new-pwd"
                  label="New password"
                  value={newPwd}
                  onChange={setNewPwd}
                  autoComplete="new-password"
                  showStrength
                />
                <PasswordInput
                  id="sec-confirm-pwd"
                  label="Confirm new password"
                  value={confirmPwd}
                  onChange={setConfirmPwd}
                  autoComplete="new-password"
                  error={
                    confirmPwd && confirmPwd !== newPwd ? 'Passwords do not match.' : undefined
                  }
                />
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="inline-flex h-11 items-center rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-60"
                >
                  {savingPwd ? 'Updating…' : 'Update Password'}
                </button>
              </form>

              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <MonitorSmartphone className="h-5 w-5 text-[#2457E6] mt-0.5 shrink-0" />
                    <div>
                      <h3 className="text-[16px] font-bold text-[#26364A]">Session management</h3>
                      <p className="text-[13.5px] text-[#526478]">
                        Sign out across all active devices and browsers.
                      </p>
                    </div>
                  </div>

                  {confirmLogoutAll ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleLogoutAll()}
                        className="rounded-xl bg-[#9F3A00] px-4 py-2 text-[13px] font-semibold text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmLogoutAll(false)}
                        className="rounded-xl border border-[#D8DEE7] px-3 py-2 text-[13px] font-semibold text-[#526478]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmLogoutAll(true)}
                      className="inline-flex h-10 shrink-0 items-center rounded-xl border border-[#FFD5A3] bg-[#FFF5E8] px-4 text-[13px] font-semibold text-[#8A4A00] hover:bg-[#FFE9CF] whitespace-nowrap"
                    >
                      Logout from all sessions
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* D. NOTIFICATION SETTINGS */}
          {activeTab === 'notifications' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Notification Settings</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  Choose which alerts you want to receive for your account and briefs.
                </p>
              </div>

              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8F7F2]/70 p-5 text-center">
                <p className="text-[14px] font-bold text-[#26364A]">You’re all caught up.</p>
                <p className="mt-0.5 text-[13px] text-[#526478]">No recent notifications.</p>
              </div>

              <div className="divide-y divide-[#EEF2F6]">
                {(
                  [
                    {
                      key: 'emailNotifications',
                      title: 'Email notifications',
                      desc: 'General updates delivered to your verified email address.',
                    },
                    {
                      key: 'accountNotifications',
                      title: 'Important account notifications',
                      desc: 'Changes affecting your email, username, or profile status.',
                    },
                    {
                      key: 'briefNotifications',
                      title: 'Brief-related notifications',
                      desc: 'Updates when analysis finishes or briefs are restored.',
                    },
                    {
                      key: 'securityNotifications',
                      title: 'Security notifications',
                      desc: 'Alerts for password resets, new sign-ins, and OTP requests.',
                    },
                  ] as {
                    key: keyof NotificationPreferences;
                    title: string;
                    desc: string;
                  }[]
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-4 cursor-pointer"
                  >
                    <div>
                      <span className="block text-[14.5px] font-bold text-[#26364A]">
                        {item.title}
                      </span>
                      <span className="block text-[13px] text-[#526478]">{item.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs[item.key]}
                      onChange={(e) =>
                        setNotifPrefs((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 shrink-0 rounded border-[#CBD5E1] accent-[#2457E6]"
                    />
                  </label>
                ))}
              </div>

              <button
                type="button"
                disabled={savingNotifs || loadingNotifs}
                onClick={() => void handleSaveNotifications()}
                className="inline-flex h-11 items-center rounded-xl bg-[#2457E6] px-5 text-[14px] font-semibold text-white hover:bg-[#1B44BB] disabled:opacity-60"
              >
                {loadingNotifs ? 'Loading…' : savingNotifs ? 'Saving…' : 'Save Notification Preferences'}
              </button>
            </section>
          )}

          {/* E. APPEARANCE SETTINGS (Bright theme preserved) */}
          {activeTab === 'appearance' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Appearance Settings</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  BriefReady uses a bright editorial light appearance for comfortable long-form reading.
                </p>
              </div>

              <div className="rounded-2xl border border-[#CFE0FA] bg-[#F8F7F2] p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#E2E6EC] text-[#2457E6]">
                    <Sun className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[14.5px] font-bold text-[#26364A]">Light appearance</p>
                    <p className="text-[13px] text-[#526478]">
                      Warm ivory canvas, pure white sheets, cobalt, orange, and mint accents.
                    </p>
                  </div>
                </div>
                <span className="text-[12.5px] font-bold text-[#1E6B4F] shrink-0">Active</span>
              </div>

              <label className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E6EC] bg-white p-5 cursor-pointer">
                <div>
                  <span className="block text-[14.5px] font-bold text-[#26364A]">
                    Reduce animations
                  </span>
                  <span className="block text-[13px] text-[#526478]">
                    Minimise floating 3D movements and page transitions throughout this session.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={reducedMotionPref}
                  onChange={(e) => onToggleReducedMotion(e.target.checked)}
                  className="h-5 w-5 shrink-0 rounded border-[#CBD5E1] accent-[#2457E6]"
                />
              </label>
            </section>
          )}

          {/* F. DATA AND PRIVACY (Includes Trash) */}
          {activeTab === 'privacy' && (
            <section className="space-y-8">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Data and Privacy</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  Manage active briefs, restore deleted items from Trash, or permanently remove them.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#EAF2FE]/65 border border-[#CFE0FA] p-5">
                <div>
                  <p className="text-[15px] font-bold text-[#26364A]">Saved Project Briefs</p>
                  <p className="text-[13.5px] text-[#526478] tabular-nums">
                    {briefCount} active {briefCount === 1 ? 'brief' : 'briefs'} in My Briefs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('my-briefs')}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white border border-[#BFD5FA] px-4 text-[13.5px] font-semibold text-[#2457E6] hover:bg-[#EAF2FE]"
                >
                  Open My Briefs
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="border-t border-[#EEF2F6] pt-6">
                <TrashPanel
                  trashItems={trashItems}
                  onRestore={onRestoreBrief}
                  onPermanentDelete={onPermanentDeleteBrief}
                  onEmptyTrash={onEmptyTrash}
                />
              </div>
            </section>
          )}

          {/* G. ACCOUNT MANAGEMENT */}
          {activeTab === 'management' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-[21px] font-bold text-[#26364A]">Account Management</h2>
                <p className="mt-1 text-[14px] text-[#526478]">
                  Sign out of BriefReady or permanently close your account.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E6EC] bg-[#F8F7F2]/60 p-5">
                <div>
                  <p className="text-[15px] font-bold text-[#26364A]">Logout</p>
                  <p className="text-[13.5px] text-[#526478]">
                    End your current BriefReady session in this browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#D8DEE7] bg-white px-4 text-[13.5px] font-semibold text-[#26364A] hover:border-[#2457E6] hover:text-[#2457E6]"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>

              <div className="rounded-2xl border border-[#FFD5A3] bg-[#FFF5E8]/75 p-5 space-y-4">
                <div>
                  <p className="text-[15px] font-bold text-[#9F3A00]">Delete account</p>
                  <p className="mt-1 text-[13.5px] text-[#26364A]">
                    Permanently delete your account and associated saved briefs.
                  </p>
                </div>

                {confirmDeleteAccount ? (
                  <div className="space-y-3 rounded-xl bg-white border border-[#FFB45C] p-4">
                    <PasswordInput
                      id="delete-confirm-password"
                      label="Confirm your password to continue"
                      value={deletePassword}
                      onChange={setDeletePassword}
                      autoComplete="current-password"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteAccount()}
                        className="rounded-xl bg-[#9F3A00] px-4 py-2 text-[13.5px] font-semibold text-white"
                      >
                        Permanently Delete Account
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteAccount(false);
                          setDeletePassword('');
                        }}
                        className="rounded-xl border border-[#D8DEE7] px-4 py-2 text-[13.5px] font-semibold text-[#526478]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(true)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#9F3A00] px-4 text-[13.5px] font-semibold text-white hover:bg-[#823000]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Account
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
