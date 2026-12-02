import { sendPasswordResetEmail, type ActionCodeSettings } from 'firebase/auth';
import { auth } from './firebase.ts';

export interface FirebaseActionParams {
  mode: string;
  oobCode: string;
}

export interface PasswordResetErrorDetails {
  kind:
    | 'expired'
    | 'used_or_invalid'
    | 'weak_password'
    | 'disabled_provider'
    | 'user_disabled'
    | 'user_not_found'
    | 'network'
    | 'unknown';
  message: string;
  canResend: boolean;
}

export function parseFirebaseActionParams(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
  hash: string = typeof window !== 'undefined' ? window.location.hash : ''
): FirebaseActionParams {
  const searchParams = new URLSearchParams(search);
  let mode = (searchParams.get('mode') || '').trim();
  let oobCode = (searchParams.get('oobCode') || '').trim();

  if ((!mode || !oobCode) && hash.includes('?')) {
    const hashQuery = hash.slice(hash.indexOf('?'));
    const hashParams = new URLSearchParams(hashQuery);
    if (!mode) mode = (hashParams.get('mode') || '').trim();
    if (!oobCode) oobCode = (hashParams.get('oobCode') || '').trim();
  }

  return { mode, oobCode };
}

export function isPasswordResetActionUrl(
  pathname: string,
  search: string,
  hash: string = ''
): boolean {
  const cleanPath = pathname.replace(/\/+$/, '');
  const { mode, oobCode } = parseFirebaseActionParams(search, hash);
  if (cleanPath === '/reset-password') return true;
  if (cleanPath === '/__/auth/action' && (!mode || mode === 'resetPassword')) return true;
  if (mode === 'resetPassword' && Boolean(oobCode)) return true;
  return false;
}

export function mapPasswordResetError(err: unknown): PasswordResetErrorDetails {
  const code = (err as { code?: string })?.code || '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/expired-action-code' || rawMessage.includes('EXPIRED_OOB_CODE')) {
    return {
      kind: 'expired',
      message:
        'Your password reset link has expired. Password reset links are time-limited and single-use — please request a new link below.',
      canResend: true,
    };
  }

  if (code === 'auth/invalid-action-code' || rawMessage.includes('INVALID_OOB_CODE')) {
    return {
      kind: 'used_or_invalid',
      message:
        'This password reset link is invalid or has already been used. If you requested multiple emails, only the newest reset link remains active.',
      canResend: true,
    };
  }

  if (code === 'auth/weak-password' || rawMessage.includes('WEAK_PASSWORD')) {
    return {
      kind: 'weak_password',
      message:
        'Password does not meet security requirements. Please enter at least 6 characters (8+ characters with letters and numbers recommended).',
      canResend: false,
    };
  }

  if (
    code === 'auth/operation-not-allowed' ||
    rawMessage.includes('PASSWORD_LOGIN_DISABLED') ||
    rawMessage.includes('OPERATION_NOT_ALLOWED')
  ) {
    return {
      kind: 'disabled_provider',
      message:
        'Email/Password authentication is currently disabled in Firebase Authentication for this project. Enable Email/Password under Firebase Console → Authentication → Sign-in method to complete password resets.',
      canResend: true,
    };
  }

  if (code === 'auth/user-disabled' || rawMessage.includes('USER_DISABLED')) {
    return {
      kind: 'user_disabled',
      message: 'This administrator account has been disabled. Please contact your system administrator.',
      canResend: false,
    };
  }

  if (code === 'auth/user-not-found' || rawMessage.includes('EMAIL_NOT_FOUND')) {
    return {
      kind: 'user_not_found',
      message: 'No active administrator account matches this reset request.',
      canResend: true,
    };
  }

  if (
    code === 'auth/network-request-failed' ||
    code === 'auth/too-many-requests' ||
    code === 'auth/internal-error'
  ) {
    return {
      kind: 'network',
      message:
        code === 'auth/too-many-requests'
          ? 'Too many authentication attempts were detected. Please wait a moment and request a new reset link.'
          : 'Network or Firebase service error while verifying your request. Please check your connection and try again.',
      canResend: true,
    };
  }

  return {
    kind: 'unknown',
    message: 'Unable to process this password reset request. Please request a fresh password reset link.',
    canResend: true,
  };
}

export async function sendAdminPasswordResetEmail(email: string): Promise<void> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail) {
    throw new Error('Please enter your registered administrator email address.');
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const actionCodeSettings: ActionCodeSettings | undefined = origin
    ? {
        url: `${origin}/admin/login`,
        handleCodeInApp: false,
      }
    : undefined;

  try {
    if (actionCodeSettings) {
      await sendPasswordResetEmail(auth, normalizedEmail, actionCodeSettings);
    } else {
      await sendPasswordResetEmail(auth, normalizedEmail);
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
      try {
        await sendPasswordResetEmail(auth, normalizedEmail);
        return;
      } catch (retryErr) {
        throw new Error(formatSendResetError(retryErr));
      }
    }
    throw new Error(formatSendResetError(err));
  }
}

function formatSendResetError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many reset emails requested. Please wait a few minutes before requesting another link.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Firebase Authentication. Please try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is disabled in Firebase Authentication for this project.';
  }
  return 'Could not send password reset email. Please verify your email address and try again.';
}
