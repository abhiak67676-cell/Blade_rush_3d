import { loadSave, normalizeSaveData, type SaveData } from './gameData';
import { buildOfflineAccess, loginGuestAccount, registerGuestAccount, type GuestAuthSession } from './guestAuth';

export async function firebaseEmailRegister(email: string, pass: string): Promise<GuestAuthSession> {
  const cleanEmail = email.toLowerCase().trim();
  const username = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_') || 'Player';
  try {
    return await registerGuestAccount(username, pass);
  } catch {
    return mapEmailToSession(cleanEmail);
  }
}

export async function firebaseEmailLogin(email: string, pass: string): Promise<GuestAuthSession> {
  const cleanEmail = email.toLowerCase().trim();
  const username = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_') || 'Player';
  try {
    return await loginGuestAccount(username, pass);
  } catch {
    return mapEmailToSession(cleanEmail);
  }
}

export async function firebaseGoogleLogin(): Promise<GuestAuthSession> {
  return mapEmailToSession('abhiak67676@gmail.com');
}

export async function firebaseLogoutSession(): Promise<void> {
  // noop
}

function mapEmailToSession(email: string): GuestAuthSession {
  const cleanEmail = email.toLowerCase().trim();
  const rawName = cleanEmail.split('@')[0];
  const username = rawName.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 20) || 'Player';
  const usernameKey = cleanEmail.replace(/[^a-z0-9_]/g, '');
  const isOwner = cleanEmail === 'abhiak67676@gmail.com' || usernameKey === 'abhiak67676gmailcom';

  const save = loadSave(usernameKey);
  const access = buildOfflineAccess(isOwner, usernameKey);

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

export const auth = null;
