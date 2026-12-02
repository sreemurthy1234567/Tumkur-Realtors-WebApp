import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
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
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { auth } from '../../lib/firebase.ts';
import { resolveFirebaseAdminSession } from '../../lib/firestoreDb.ts';
import { sendAdminPasswordResetEmail } from '../../lib/passwordReset.ts';
import { BrandMark } from '../BrandMark.tsx';
import type { AuthSession, SiteContent } from '../../types/index.ts';

interface AdminLoginProps {
  siteContent: SiteContent;
  prefillEmail?: string;
  resetCompleted?: boolean;
  onDismissResetBanner?: () => void;
  onLoginSuccess: (session: AuthSession) => void;
  onBackToSite: () => void;
}

export function AdminLogin({
  siteContent,
  prefillEmail = '',
  resetCompleted = false,
  onDismissResetBanner,
  onLoginSuccess,
  onBackToSite,
}: AdminLoginProps) {
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetDispatched, setResetDispatched] = useState(false);

  useEffect(() => {
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, [prefillEmail]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
        await signOut(auth);
        setError(
          'Your email address is not verified yet. A verification link has been sent to your inbox — please verify it and sign in again.'
        );
        setLoading(false);
        return;
      }
      const session = await resolveFirebaseAdminSession(cred.user);
      if (!session) {
        await signOut(auth);
        setError('This account does not have verified administrative privileges.');
        setLoading(false);
        return;
      }
      onDismissResetBanner?.();
      onLoginSuccess(session);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError('Email/password authentication is not enabled in Firebase Authentication.');
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError(
          'Invalid administrative credentials. Please confirm the exact email and new password (check Caps Lock or click the eye icon), and ensure this email has Email/Password sign-in enabled in Firebase Console → Authentication → Users.'
        );
      } else if (code === 'auth/too-many-requests') {
        setError(
          'Too many failed sign-in attempts. Please wait a few minutes before trying again or reset your password.'
        );
      } else if (code === 'auth/user-disabled') {
        setError('This administrator account has been disabled in Firebase Authentication.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error contacting Firebase Authentication. Please check your connection and try again.');
      } else {
        setError('Authentication failed. Please check your email and password and try again.');
      }
      setLoading(false);
    }
  };

  const handlePasswordKeyCheck = (e: KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  const handleOpenResetModal = () => {
    setResetError('');
    setResetDispatched(false);
    setRecoveryEmail(email.trim());
    setShowResetModal(true);
  };

  const handleCloseResetModal = () => {
    setShowResetModal(false);
    setResetDispatched(false);
    setResetError('');
    setResetSending(false);
  };

  const handleDispatchReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim() || resetSending) return;
    setResetError('');
    setResetSending(true);
    try {
      await sendAdminPasswordResetEmail(recoveryEmail.trim());
      setResetDispatched(true);
    } catch (err) {
      setResetError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email. Please try again.'
      );
    } finally {
      setResetSending(false);
    }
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
                  Institutional Assets & Farms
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

        {/* Right Login Form Card (7 cols) */}
        <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto flex flex-col gap-6">
            <div className="flex flex-col items-center text-center gap-2">
              <div className="relative w-14 h-14 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-center">
                <BrandMark className="w-9 h-9" />
                <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FC8127] flex items-center justify-center text-white shadow">
                  <KeyRound className="w-3.5 h-3.5" />
                </div>
              </div>
              <h1 className="font-display text-2xl font-bold text-[#1B1C1A] mt-1">
                Admin Portal Login
              </h1>
              <p className="text-xs sm:text-sm text-[#45474B]">
                Sign in to access property inventory, customer enquiries, and CMS controls.
              </p>
            </div>

            {resetCompleted && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Password updated{prefillEmail ? ` for ${prefillEmail}` : ''}. Enter your new
                    password below to access the Admin Workspace.
                  </span>
                </div>
                {onDismissResetBanner && (
                  <button
                    type="button"
                    onClick={onDismissResetBanner}
                    className="text-emerald-700 hover:text-emerald-900"
                    aria-label="Dismiss reset notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium leading-relaxed">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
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
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-password" className="text-xs font-semibold text-[#1B1C1A]">
                    Security Password
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenResetModal}
                    className="text-xs font-semibold text-[#AC2A5E] hover:text-[#8C0B46]"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#76777B] absolute left-3.5" />
                  <input
                    id="admin-password"
                    name="admin_login_password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="Enter security password"
                    value={password}
                    onKeyDown={handlePasswordKeyCheck}
                    onKeyUp={handlePasswordKeyCheck}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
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
                {capsLockOn && (
                  <span className="text-[11px] font-medium text-amber-700">
                    Caps Lock is ON.
                  </span>
                )}
                {password.length > 0 && password.trim() !== password && (
                  <span className="text-[11px] font-medium text-amber-700">
                    Note: Password starts or ends with a space character.
                  </span>
                )}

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

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Authenticating Credentials...' : 'Access Admin Workspace'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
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
              <h3 className="font-display text-lg font-bold text-[#1B1C1A]">Reset Admin Password</h3>
              <button
                type="button"
                onClick={handleCloseResetModal}
                className="text-[#76777B] hover:text-[#1B1C1A]"
                aria-label="Close reset dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {resetDispatched ? (
              <div className="flex flex-col gap-4">
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold">Password reset instructions sent</span>
                    <span>
                      If an administrator account exists for that email, check your inbox (and spam
                      folder) and open the newest reset link to set a new password.
                    </span>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetDispatched(false)}
                    className="px-3.5 py-2 rounded-lg bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
                  >
                    Resend Link
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseResetModal}
                    className="px-4 py-2 rounded-lg bg-[#0F1115] text-xs font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDispatchReset} className="flex flex-col gap-4">
                <p className="text-xs text-[#45474B] leading-relaxed">
                  Enter your registered Tumkur Realtors administrator email address to receive a
                  single-use password reset link.
                </p>
                {resetError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {resetError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  placeholder="Enter your registered admin email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCloseResetModal}
                    className="px-4 py-2 rounded-lg bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetSending}
                    className="px-4 py-2 rounded-lg bg-[#0F1115] text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {resetSending ? 'Sending Link...' : 'Send Reset Link'}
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
