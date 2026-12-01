import { useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  MessageCircle,
  MailCheck,
  UserPlus,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../../lib/firebase.ts';
import { resolveFirebaseAuthState } from '../../lib/firestoreDb.ts';
import { BrandMark } from '../BrandMark.tsx';
import type { AuthSession, SiteContent } from '../../types/index.ts';

export interface PendingAdminAuthState {
  type: 'unverified' | 'unauthorized';
  email: string;
  uid: string;
}

interface AdminLoginProps {
  siteContent: SiteContent;
  pendingAuthState?: PendingAdminAuthState | null;
  onClearPendingAuth?: () => void;
  onLoginSuccess: (session: AuthSession) => void;
  onBackToSite: () => void;
}

export function AdminLogin({
  siteContent,
  pendingAuthState = null,
  onClearPendingAuth,
  onLoginSuccess,
  onBackToSite,
}: AdminLoginProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [localPendingAuth, setLocalPendingAuth] = useState<PendingAdminAuthState | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  const [showResetModal, setShowResetModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetDispatched, setResetDispatched] = useState(false);

  const activePending = localPendingAuth ?? pendingAuthState;

  const strengthScore =
    !password ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 4;
  const strengthLabel =
    strengthScore === 0
      ? 'Enter Credential'
      : strengthScore === 1
        ? 'Weak Index'
        : strengthScore === 2
          ? 'Moderate'
          : 'Optimal (256-Bit)';

  const clearFeedback = () => {
    setError('');
    setStatusMessage('');
  };

  const switchAuthMode = (nextMode: 'signin' | 'signup') => {
    setAuthMode(nextMode);
    clearFeedback();
    setLocalPendingAuth(null);
    onClearPendingAuth?.();
  };

  const handleResolutionOutcome = async (
    resolution: Awaited<ReturnType<typeof resolveFirebaseAuthState>>,
    sendVerificationIfUnverified = false
  ): Promise<boolean> => {
    if (resolution.status === 'authorized') {
      setLocalPendingAuth(null);
      onClearPendingAuth?.();
      onLoginSuccess(resolution.session);
      return true;
    }

    if (resolution.status === 'unverified') {
      setLocalPendingAuth({
        type: 'unverified',
        email: resolution.email,
        uid: resolution.uid,
      });
      if (sendVerificationIfUnverified && auth.currentUser) {
        try {
          await sendEmailVerification(auth.currentUser);
          setStatusMessage(
            `Verification link sent to ${resolution.email}. Check your inbox (and spam folder), then verify below.`
          );
        } catch {
          setStatusMessage(
            `Please verify ${resolution.email} using the verification link sent to your inbox.`
          );
        }
      }
      return false;
    }

    // Verified email, but UID has not been granted admin privileges yet
    setLocalPendingAuth({
      type: 'unauthorized',
      email: resolution.email,
      uid: resolution.uid,
    });
    await signOut(auth).catch(() => {});
    return false;
  };

  const handleGoogleSignIn = async () => {
    clearFeedback();
    setLocalPendingAuth(null);
    onClearPendingAuth?.();
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const resolution = await resolveFirebaseAuthState(cred.user);
      await handleResolutionOutcome(resolution, false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in popup was closed before completing authentication.');
      } else {
        setError('Unable to complete Google sign-in. Please verify popup permissions and try again.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (authMode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    }

    setLoading(true);
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: fullName.trim() }).catch(() => {});
        await sendEmailVerification(cred.user);
        setLocalPendingAuth({
          type: 'unverified',
          email: (cred.user.email || cleanEmail).toLowerCase(),
          uid: cred.user.uid,
        });
        setStatusMessage(
          `Account created for ${cleanEmail}. A verification email has been sent — please click the link in your inbox, then click "Verify & Continue".`
        );
        return;
      }

      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await cred.user.reload().catch(() => {});
      if (cred.user.emailVerified) {
        await cred.user.getIdToken(true).catch(() => {});
      }
      const resolution = await resolveFirebaseAuthState(cred.user);
      await handleResolutionOutcome(resolution, false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/password authentication is not enabled in Firebase Console. Please enable Email/Password under Authentication → Sign-in method.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setError(
          'An account already exists with this email address. Switch to "Sign In" or use "Forgot Password?".'
        );
      } else if (code === 'auth/weak-password') {
        setError('Password is too weak. Please choose at least 6 characters.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Please check your credentials or create an account.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many attempts detected. Please wait a moment before trying again.');
      } else {
        setError('Authentication failed. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    clearFeedback();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Session expired. Please sign in again with your email and password.');
      setLocalPendingAuth(null);
      onClearPendingAuth?.();
      return;
    }
    setVerificationBusy(true);
    try {
      await currentUser.reload();
      await currentUser.getIdToken(true);
      const resolution = await resolveFirebaseAuthState(currentUser);
      if (resolution.status === 'unverified') {
        setStatusMessage('');
        setError(
          'Email verification is still pending. Please open the link sent to your inbox first, then click "Verify & Continue".'
        );
        return;
      }
      await handleResolutionOutcome(resolution, false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to refresh verification status.';
      setError(msg);
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleResendVerification = async () => {
    clearFeedback();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Please sign in again to resend the verification email.');
      return;
    }
    setVerificationBusy(true);
    try {
      await sendEmailVerification(currentUser);
      setStatusMessage(`A fresh verification link was sent to ${currentUser.email}.`);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/too-many-requests') {
        setError('Verification email was sent recently. Please wait a minute before requesting another.');
      } else {
        setError('Failed to send verification email. Please try again shortly.');
      }
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    clearFeedback();
    setLocalPendingAuth(null);
    onClearPendingAuth?.();
    await signOut(auth).catch(() => {});
  };

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleDispatchReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    try {
      await sendPasswordResetEmail(auth, recoveryEmail.trim());
    } catch {
      // Do not leak user existence
    }
    setResetDispatched(true);
    setTimeout(() => {
      setShowResetModal(false);
      setResetDispatched(false);
      setRecoveryEmail('');
    }, 1800);
  };

  return (
    <div className="min-h-screen bg-[#FBF9F6] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#45474B] hover:text-[#0F1115] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Public Website</span>
        </button>
        <span className="text-xs text-[#76777B]">Tumkur Realtors · Administrative Access</span>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-xl bg-[#FFFFFF] border border-[#E4E2DF]">
        {/* Left Architectural Showcase (5 cols) */}
        <div className="relative lg:col-span-5 bg-[#0F1115] p-8 lg:p-10 text-white flex flex-col justify-between overflow-hidden min-h-[420px] lg:min-h-[620px]">
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <svg className="w-full h-full text-[#FC8127]" fill="none" viewBox="0 0 400 600">
              <circle cx="340" cy="80" opacity="0.6" r="180" stroke="currentColor" strokeDasharray="4 6" strokeWidth="1.2" />
              <circle cx="340" cy="80" opacity="0.3" r="260" stroke="currentColor" strokeWidth="0.8" />
              <path d="M-60 480L320 100M-20 540L360 160M20 600L400 220" opacity="0.4" stroke="currentColor" strokeWidth="1" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col gap-6">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFDBC9]">
              Executive CMS Console
            </div>

            <div className="flex items-center gap-3">
              <BrandMark className="w-11 h-11 shrink-0" />
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  Tumkur Realtors
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#A6A8B2]">
                  Institutional Assets &amp; Farms
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 py-8 flex flex-col gap-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#FFB68B] font-semibold">
              Advisory Ethos
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
              Exceptional Properties,
              <br />
              Exceptional Clients.
            </h2>
            <div className="p-4 rounded-xl bg-white/10 border border-white/10">
              <p className="text-sm text-[#FFDBC9] italic">"{siteContent.kannadaMotto}"</p>
              <span className="text-xs text-white/70 mt-1 block">
                Your Dream Property, Our Core Commitment
              </span>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-white/75">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FC8127]" />
              <span>Role-Based Encrypted Session</span>
            </div>
            <span className="font-mono text-[11px] text-white/50">TUDA · KIADB</span>
          </div>
        </div>

        {/* Right Login / Sign Up Form Card (7 cols) */}
        <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto flex flex-col gap-5">
            <div className="flex flex-col items-center text-center gap-2">
              <div className="relative w-14 h-14 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-center">
                <BrandMark className="w-9 h-9" />
                <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FC8127] flex items-center justify-center text-white shadow">
                  {authMode === 'signup' ? (
                    <UserPlus className="w-3.5 h-3.5" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5" />
                  )}
                </div>
              </div>
              <h1 className="font-display text-2xl font-bold text-[#1B1C1A] mt-1">
                {activePending?.type === 'unverified'
                  ? 'Verify Your Email Address'
                  : activePending?.type === 'unauthorized'
                    ? 'Admin Approval Required'
                    : authMode === 'signup'
                      ? 'Create Admin Account'
                      : 'Admin Portal Login'}
              </h1>
              <p className="text-xs sm:text-sm text-[#45474B]">
                {activePending?.type === 'unverified'
                  ? 'Complete email verification to activate your Firebase Admin Workspace session.'
                  : activePending?.type === 'unauthorized'
                    ? 'Your email is verified. Super Admin role activation is required for workspace access.'
                    : authMode === 'signup'
                      ? 'Register an authorized Tumkur Realtors team account with email verification.'
                      : 'Sign in to access property inventory, customer enquiries, and CMS controls.'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            {activePending?.type === 'unverified' ? (
              <div className="p-5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-lg bg-[#FFF5EE] border border-[#FC8127]/40 text-[#994600] flex items-center justify-center shrink-0">
                    <MailCheck className="w-5 h-5" />
                  </span>
                  <div className="text-xs text-[#45474B] leading-relaxed">
                    <div className="font-bold text-[#1B1C1A] text-sm">{activePending.email}</div>
                    <p className="mt-1">
                      Open the verification link sent to this email address. Once verified, click{' '}
                      <strong className="text-[#1B1C1A]">Verify &amp; Continue</strong> below.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={verificationBusy}
                  onClick={handleCheckVerified}
                  className="w-full h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 text-[#FC8127] ${verificationBusy ? 'animate-spin' : ''}`} />
                  <span>{verificationBusy ? 'Checking Verification...' : 'Verify & Continue'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={verificationBusy}
                    onClick={handleResendVerification}
                    className="h-10 rounded-lg bg-[#FFFFFF] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] disabled:opacity-60"
                  >
                    Resend Email
                  </button>
                  <button
                    type="button"
                    disabled={verificationBusy}
                    onClick={handleSwitchAccount}
                    className="h-10 rounded-lg bg-[#FFFFFF] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#45474B]"
                  >
                    Use Other Account
                  </button>
                </div>
              </div>
            ) : activePending?.type === 'unauthorized' ? (
              <div className="p-5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-4">
                <div className="text-xs text-[#45474B] leading-relaxed flex flex-col gap-2">
                  <div>
                    Signed-in account: <strong className="text-[#1B1C1A]">{activePending.email}</strong>
                  </div>
                  <p>
                    This account is email-verified, but has not yet been assigned an Admin role in Tumkur Realtors. Share your User UID below with the Super Admin (<strong className="text-[#1B1C1A]">tumkur.realtors@gmail.com</strong>) to activate access under <strong>Admin Users &amp; Roles</strong>.
                  </p>
                  <div className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] flex items-center justify-between gap-2">
                    <code className="text-[11px] font-mono text-[#1B1C1A] truncate">
                      {activePending.uid}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyUid(activePending.uid)}
                      className="px-2.5 py-1 rounded bg-[#F5F3F0] hover:bg-[#EAE8E5] text-[11px] font-semibold text-[#1B1C1A] inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedUid ? <Check className="w-3 h-3 text-[#128C7E]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedUid ? 'Copied' : 'Copy UID'}</span>
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="w-full h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold"
                >
                  Back to Admin Sign In
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || loading}
                  className="w-full h-11 rounded-lg bg-[#FFFFFF] hover:bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-semibold text-[#1B1C1A] inline-flex items-center justify-center gap-2.5 shadow-xs transition-colors disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{googleLoading ? 'Verifying Google Session...' : 'Continue with Google'}</span>
                </button>

                <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#76777B]">
                  <span className="flex-1 h-px bg-[#E4E2DF]" />
                  <span>Email &amp; Password</span>
                  <span className="flex-1 h-px bg-[#E4E2DF]" />
                </div>

                {/* Sign In / Sign Up Mode Switcher */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF]">
                  <button
                    type="button"
                    onClick={() => switchAuthMode('signin')}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                      authMode === 'signin'
                        ? 'bg-[#FFFFFF] text-[#1B1C1A] shadow-xs'
                        : 'text-[#45474B] hover:text-[#1B1C1A]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchAuthMode('signup')}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                      authMode === 'signup'
                        ? 'bg-[#FFFFFF] text-[#1B1C1A] shadow-xs'
                        : 'text-[#45474B] hover:text-[#1B1C1A]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
                  {authMode === 'signup' && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="admin-fullname" className="text-xs font-semibold text-[#1B1C1A]">
                        Full Name
                      </label>
                      <input
                        id="admin-fullname"
                        name="admin_signup_name"
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="admin-email" className="text-xs font-semibold text-[#1B1C1A] flex justify-between">
                      <span>Admin Email</span>
                      <span className="text-[11px] text-[#76777B] uppercase tracking-wider">Authorized Personnel</span>
                    </label>
                    <input
                      id="admin-email"
                      name="admin_login_email"
                      type="email"
                      required
                      autoComplete="off"
                      placeholder="Enter authorized admin email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="admin-password" className="text-xs font-semibold text-[#1B1C1A]">
                        Security Password
                      </label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => setShowResetModal(true)}
                          className="text-xs font-semibold text-[#AC2A5E] hover:text-[#8C0B46]"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#76777B] absolute left-3.5" />
                      <input
                        id="admin-password"
                        name="admin_login_password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder={authMode === 'signup' ? 'Create password (min 6 chars)' : 'Enter security password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 text-[#76777B] hover:text-[#1B1C1A]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Strength meter */}
                    <div className="pt-1 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold">
                        <span className="text-[#76777B]">Password Security Index</span>
                        <span className={strengthScore === 1 ? 'text-red-600' : 'text-[#994600]'}>
                          {strengthLabel}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 h-1.5">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`rounded-full transition-colors ${
                              strengthScore >= bar
                                ? strengthScore === 1
                                  ? 'bg-red-600'
                                  : 'bg-[#FC8127]'
                                : 'bg-[#E4E2DF]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {authMode === 'signup' && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="admin-confirm-password" className="text-xs font-semibold text-[#1B1C1A]">
                        Confirm Password
                      </label>
                      <input
                        id="admin-confirm-password"
                        name="admin_confirm_password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Re-enter security password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    <span>
                      {loading
                        ? authMode === 'signup'
                          ? 'Creating Account...'
                          : 'Authenticating Credentials...'
                        : authMode === 'signup'
                          ? 'Create Account & Verify Email'
                          : 'Access Admin Workspace'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="pt-6 text-center">
            <a
              href={`https://wa.me/${siteContent.whatsappNumber}?text=Admin%20Workspace%20Support%20Required`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] text-xs text-[#1B1C1A] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#128C7E]" />
              <span>
                Technical Desk: <strong className="tabular-nums">{siteContent.phoneDisplay}</strong>
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1B1C1A]">Reset Security Key</h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="text-[#76777B] hover:text-[#1B1C1A]"
                aria-label="Close reset dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {resetDispatched ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>Recovery instructions dispatched to authorized administrative contact.</span>
              </div>
            ) : (
              <form onSubmit={handleDispatchReset} className="flex flex-col gap-4">
                <p className="text-xs text-[#45474B] leading-relaxed">
                  Enter your designated Tumkur Realtors corporate email to trigger an authorization token.
                </p>
                <input
                  type="email"
                  required
                  placeholder="Enter your corporate email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="px-4 py-2 rounded-lg bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0F1115] text-xs font-semibold text-white"
                  >
                    Dispatch Token
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
