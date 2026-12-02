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
} from 'lucide-react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../../lib/firebase.ts';
import { resolveFirebaseAdminSession } from '../../lib/firestoreDb.ts';
import { BrandMark } from '../BrandMark.tsx';
import type { AuthSession, SiteContent } from '../../types/index.ts';

interface AdminLoginProps {
  siteContent: SiteContent;
  onLoginSuccess: (session: AuthSession) => void;
  onBackToSite: () => void;
}

export function AdminLogin({ siteContent, onLoginSuccess, onBackToSite }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetDispatched, setResetDispatched] = useState(false);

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

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const session = await resolveFirebaseAdminSession(cred.user);
      if (!session) {
        await signOut(auth);
        setError(
          `Access denied: ${cred.user.email || 'This account'} is not authorized for Tumkur Realtors Admin Workspace.`
        );
        setGoogleLoading(false);
        return;
      }
      onLoginSuccess(session);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in popup was closed before completing authentication.');
      } else {
        setError('Unable to complete Google sign-in. Please verify popup permissions and try again.');
      }
      setGoogleLoading(false);
    }
  };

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
          'Your email address is not verified yet. A verification link has been sent to your inbox — verify it and sign in again, or use "Sign in with Google".'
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
      onLoginSuccess(session);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/password login is not enabled on this project. Please use "Sign in with Google" above.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid administrative credentials.');
      } else {
        setError('Authentication failed. Please use "Sign in with Google" or check your credentials.');
      }
      setLoading(false);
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

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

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
              <span>{googleLoading ? 'Verifying Google Session...' : 'Sign in with Google'}</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#76777B]">
              <span className="flex-1 h-px bg-[#E4E2DF]" />
              <span>Or Corporate Credentials</span>
              <span className="flex-1 h-px bg-[#E4E2DF]" />
            </div>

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
                  onChange={(e) => setEmail(e.target.value)}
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
                    onClick={() => setShowResetModal(true)}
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
