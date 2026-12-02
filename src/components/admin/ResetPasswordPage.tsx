import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../../lib/firebase.ts';
import {
  mapPasswordResetError,
  parseFirebaseActionParams,
  sendAdminPasswordResetEmail,
} from '../../lib/passwordReset.ts';
import { BrandMark } from '../BrandMark.tsx';
import type { SiteContent } from '../../types/index.ts';

interface ResetPasswordPageProps {
  siteContent: SiteContent;
  onNavigateToLogin: (prefillEmail?: string, resetCompleted?: boolean) => void;
  onBackToSite: () => void;
}

type ResetStage = 'verifying' | 'ready' | 'invalid' | 'success';

export function ResetPasswordPage({
  siteContent,
  onNavigateToLogin,
  onBackToSite,
}: ResetPasswordPageProps) {
  const actionParams = useMemo(() => {
    if (typeof window === 'undefined') return { mode: '', oobCode: '' };
    return parseFirebaseActionParams(window.location.search, window.location.hash);
  }, []);

  const [stage, setStage] = useState<ResetStage>('verifying');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [linkError, setLinkError] = useState('');
  const [canResendLink, setCanResendLink] = useState(true);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [redirectSeconds, setRedirectSeconds] = useState(3);

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'sent' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  const verifiedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    const { mode, oobCode } = actionParams;
    const guardKey = `${mode}:${oobCode ? 'present' : 'missing'}`;

    if (verifiedCodeRef.current === guardKey) {
      return;
    }
    verifiedCodeRef.current = guardKey;

    if (!oobCode) {
      setStage('invalid');
      setLinkError(
        'This password reset link is incomplete or missing its security verification token. Please request a new password reset link below.'
      );
      setCanResendLink(true);
      return;
    }

    if (mode && mode !== 'resetPassword') {
      setStage('invalid');
      setLinkError(
        'This link is not a valid password reset request. Please request a fresh password reset link below.'
      );
      setCanResendLink(true);
      return;
    }

    let cancelled = false;
    setStage('verifying');
    setLinkError('');

    verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        if (cancelled) return;
        setVerifiedEmail(email);
        setResendEmail(email);
        setStage('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        const mapped = mapPasswordResetError(err);
        setLinkError(mapped.message);
        setCanResendLink(mapped.canResend);
        setStage('invalid');
      });

    return () => {
      cancelled = true;
    };
  }, [actionParams]);

  useEffect(() => {
    if (stage !== 'success') return;
    setRedirectSeconds(3);
    const interval = window.setInterval(() => {
      setRedirectSeconds((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    const timeout = window.setTimeout(() => {
      onNavigateToLogin(verifiedEmail || undefined, true);
    }, 3000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [stage, verifiedEmail, onNavigateToLogin]);

  const strengthScore =
    !newPassword ? 0 : newPassword.length < 6 ? 1 : newPassword.length < 10 ? 2 : 4;
  const strengthLabel =
    strengthScore === 0
      ? 'Enter New Password'
      : strengthScore === 1
        ? 'Too Short (Min 6 Characters)'
        : strengthScore === 2
          ? 'Moderate'
          : 'Strong';

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    if (newPassword.length < 6) {
      setFormError(
        'Password does not meet requirements. Please enter at least 6 characters (8+ characters recommended).'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('Password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await confirmPasswordReset(auth, actionParams.oobCode, newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setStage('success');
    } catch (err) {
      const mapped = mapPasswordResetError(err);
      if (mapped.kind === 'weak_password') {
        setFormError(mapped.message);
      } else if (mapped.kind === 'network') {
        setFormError(mapped.message);
      } else {
        setLinkError(mapped.message);
        setCanResendLink(mapped.canResend);
        setStage('invalid');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendLink = async (e: FormEvent) => {
    e.preventDefault();
    if (resending) return;
    setResendStatus('idle');
    setResendMessage('');
    setResending(true);

    try {
      await sendAdminPasswordResetEmail(resendEmail);
      setResendStatus('sent');
      setResendMessage(
        'A fresh password reset link has been sent. Please open the newest email in your inbox and click that link.'
      );
    } catch (err) {
      setResendStatus('error');
      setResendMessage(
        err instanceof Error
          ? err.message
          : 'Unable to send a password reset email right now. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F6] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigateToLogin(verifiedEmail || undefined)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#45474B] hover:text-[#0F1115] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Admin Login</span>
        </button>
        <button
          type="button"
          onClick={onBackToSite}
          className="text-xs font-medium text-[#76777B] hover:text-[#1B1C1A] transition-colors"
        >
          Tumkur Realtors · Public Website
        </button>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-xl bg-[#FFFFFF] border border-[#E4E2DF]">
        {/* Left Architectural Showcase (5 cols) */}
        <div className="relative lg:col-span-5 bg-[#0F1115] p-8 lg:p-10 text-white flex flex-col justify-between overflow-hidden min-h-[280px] lg:min-h-[600px]">
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <svg className="w-full h-full text-[#FC8127]" fill="none" viewBox="0 0 400 600">
              <circle
                cx="340"
                cy="80"
                opacity="0.6"
                r="180"
                stroke="currentColor"
                strokeDasharray="4 6"
                strokeWidth="1.2"
              />
              <circle cx="340" cy="80" opacity="0.3" r="260" stroke="currentColor" strokeWidth="0.8" />
              <path
                d="M-60 480L320 100M-20 540L360 160M20 600L400 220"
                opacity="0.4"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col gap-6">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFDBC9]">
              Credential Recovery
            </div>

            <div className="flex items-center gap-3">
              <BrandMark className="w-11 h-11 shrink-0" />
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  Tumkur Realtors
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#A6A8B2]">
                  Admin Portal Security
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 py-6 lg:py-8 flex flex-col gap-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#FFB68B] font-semibold">
              Verified Access Protocol
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
              Update Your Admin
              <br />
              Access Password.
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Password reset tokens are single-use and verified directly through Firebase Authentication.
            </p>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-white/75">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FC8127]" />
              <span>Single-Use Token Verification</span>
            </div>
            <span className="font-mono text-[11px] text-white/50">TUDA · KIADB</span>
          </div>
        </div>

        {/* Right Password Reset Form Card (7 cols) */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-12 flex flex-col justify-between bg-[#FFFFFF]">
          <div className="w-full max-w-md mx-auto flex flex-col gap-6">
            <div className="flex flex-col items-center text-center gap-2">
              <div className="relative w-14 h-14 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-center">
                <BrandMark className="w-9 h-9" />
                <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FC8127] flex items-center justify-center text-white shadow">
                  <KeyRound className="w-3.5 h-3.5" />
                </div>
              </div>
              <h1 className="font-display text-2xl font-bold text-[#1B1C1A] mt-1">
                Reset Admin Password
              </h1>
              <p className="text-xs sm:text-sm text-[#45474B]">
                Set a new security password for your Tumkur Realtors Admin Portal account.
              </p>
            </div>

            {stage === 'verifying' && (
              <div className="p-6 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col items-center text-center gap-3">
                <RefreshCw className="w-6 h-6 text-[#FC8127] animate-spin" />
                <div className="text-sm font-semibold text-[#1B1C1A]">
                  Verifying Password Reset Link...
                </div>
                <p className="text-xs text-[#45474B]">
                  Confirming your reset request with Firebase Authentication. Please wait a moment.
                </p>
              </div>
            )}

            {stage === 'ready' && (
              <form onSubmit={handleConfirmReset} autoComplete="off" className="flex flex-col gap-4">
                {verifiedEmail && (
                  <div className="px-3.5 py-2.5 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#45474B] font-medium">Authorized Account</span>
                    <span className="font-semibold text-[#1B1C1A] truncate">{verifiedEmail}</span>
                  </div>
                )}

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
                  >
                    {formError}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="new-admin-password" className="text-xs font-semibold text-[#1B1C1A]">
                      New Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="text-xs font-semibold text-[#45474B] hover:text-[#1B1C1A]"
                    >
                      {showNewPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-[#76777B] absolute left-3.5" />
                    <input
                      id="new-admin-password"
                      name="new_password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Enter new password (min 6 characters)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      className="absolute right-3 text-[#76777B] hover:text-[#1B1C1A]"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Strength meter */}
                  <div className="pt-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold">
                      <span className="text-[#76777B]">Password Strength</span>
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
                  {newPassword.length > 0 && newPassword.trim() !== newPassword && (
                    <span className="text-[11px] font-medium text-amber-700">
                      Note: Your password starts or ends with a space character.
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="confirm-admin-password"
                      className="text-xs font-semibold text-[#1B1C1A]"
                    >
                      Confirm New Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="text-xs font-semibold text-[#45474B] hover:text-[#1B1C1A]"
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-[#76777B] absolute left-3.5" />
                    <input
                      id="confirm-admin-password"
                      name="confirm_password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-3 text-[#76777B] hover:text-[#1B1C1A]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                    <span className="text-[11px] font-medium text-red-600">
                      Passwords do not match yet.
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {stage === 'invalid' && (
              <div className="flex flex-col gap-5">
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3"
                >
                  <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold">Password Reset Link Unavailable</span>
                    <p className="text-xs leading-relaxed">{linkError}</p>
                  </div>
                </div>

                {canResendLink && (
                  <form
                    onSubmit={handleResendLink}
                    className="p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-3"
                  >
                    <div className="text-xs font-bold text-[#1B1C1A]">
                      Resend Password Reset Link
                    </div>
                    <p className="text-xs text-[#45474B] leading-relaxed">
                      Enter your registered Tumkur Realtors admin email to receive a new single-use
                      reset link.
                    </p>

                    {resendStatus === 'sent' && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{resendMessage}</span>
                      </div>
                    )}

                    {resendStatus === 'error' && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                        {resendMessage}
                      </div>
                    )}

                    <div className="relative flex items-center">
                      <Mail className="w-4 h-4 text-[#76777B] absolute left-3.5" />
                      <input
                        type="email"
                        required
                        placeholder="Enter registered admin email"
                        value={resendEmail}
                        onChange={(e) => setResendEmail(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={resending}
                      className="h-10 px-4 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                      <span>{resending ? 'Sending Reset Link...' : 'Resend Password Reset Link'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {stage === 'success' && (
              <div className="flex flex-col gap-4">
                <div
                  role="status"
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold">Password Updated Successfully</span>
                    <p className="text-xs leading-relaxed">
                      Your Tumkur Realtors administrator password has been changed. Redirecting to
                      Admin Login in {redirectSeconds}s...
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateToLogin(verifiedEmail || undefined, true)}
                  className="w-full h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Continue to Admin Login</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="pt-6 text-center border-t border-[#E4E2DF] mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigateToLogin(verifiedEmail || undefined, stage === 'success')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#AC2A5E] hover:text-[#8C0B46] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Tumkur Realtors Admin Login</span>
            </button>
            <a
              href={`https://wa.me/${siteContent.whatsappNumber}?text=Admin%20Password%20Reset%20Support%20Required`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#45474B] hover:text-[#1B1C1A] transition-colors"
            >
              Technical Desk: <strong className="tabular-nums">{siteContent.phoneDisplay}</strong>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
