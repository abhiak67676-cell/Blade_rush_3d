import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { loadSave, normalizeSaveData } from './gameData';
import {
  buildOfflineAccess,
  findOfflineBan,
  isBackendUnavailableError,
  isOwnerIdentityClient,
  loginGuestAccount,
  registerGuestAccount,
  type GuestAuthSession,
} from './guestAuth';

function getFirebaseAuthSafe() {
  try {
    if (!firebaseConfig?.apiKey || !firebaseConfig?.projectId) return null;
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    return getAuth(app);
  } catch {
    return null;
  }
}

export const auth = getFirebaseAuthSafe();

function deriveUsernameFromEmail(email: string): string {
  const raw = email.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') || 'Player';
  if (raw.length >= 3) return raw.slice(0, 24);
  return `${raw}_acc`.slice(0, 24);
}

export async function firebaseEmailRegister(email: string, pass: string): Promise<GuestAuthSession> {
  const cleanEmail = email.toLowerCase().trim();
  const username = deriveUsernameFromEmail(cleanEmail);
  return await registerGuestAccount(username, pass, cleanEmail);
}

export async function firebaseEmailLogin(email: string, pass: string): Promise<GuestAuthSession> {
  const cleanEmail = email.toLowerCase().trim();
  return await loginGuestAccount(cleanEmail, pass, cleanEmail);
}

export async function firebaseGoogleLogin(): Promise<GuestAuthSession> {
  const fbAuth = auth ?? getFirebaseAuthSafe();
  if (!fbAuth) {
    throw new Error('Google Sign-In is unavailable right now. Please sign in with your Gmail and password below.');
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(fbAuth, provider);
    const email = (cred.user?.email || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Google account did not return an email address.');
    }
    const username = deriveUsernameFromEmail(email);
    const oauthPass = `fb_${cred.user.uid.slice(0, 20)}`;
    try {
      return await loginGuestAccount(email, oauthPass, email);
    } catch (loginErr) {
      if (isBackendUnavailableError(loginErr)) {
        return mapEmailToSession(email);
      }
      try {
        return await registerGuestAccount(username, oauthPass, email);
      } catch {
        return mapEmailToSession(email);
      }
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/unauthorized-domain' ||
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found'
    ) {
      throw new Error(
        'Google popup sign-in is not enabled on this domain yet. Sign in or register with your Gmail and password below.'
      );
    }
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Google sign-in popup was closed before completing.');
    }
    throw err instanceof Error
      ? err
      : new Error('Google Sign-In failed. Please sign in with your Gmail and password below.');
  }
}

export async function firebaseLogoutSession(): Promise<void> {
  if (auth) {
    try {
      await signOut(auth);
    } catch {
      // Ignore Firebase signOut errors
    }
  }
}

function mapEmailToSession(email: string): GuestAuthSession {
  const cleanEmail = email.toLowerCase().trim();
  const username = deriveUsernameFromEmail(cleanEmail);
  const usernameKey = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
  const isOwner = isOwnerIdentityClient(usernameKey, cleanEmail);

  const save = loadSave(usernameKey);
  const access = buildOfflineAccess(isOwner, usernameKey, cleanEmail);

  const offlineBan = findOfflineBan(usernameKey, cleanEmail);
  if (offlineBan && !isOwner) {
    access.isBanned = true;
    access.banReason = offlineBan.reason || 'Banned by admin';
  }

  return {
    account: {
      username,
      usernameKey,
      isOwner,
      createdAt: Date.now(),
    },
    access,
    save: normalizeSaveData(save),
    offline: true,
  };
}
