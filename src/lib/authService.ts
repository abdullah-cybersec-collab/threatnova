import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { sealVault, unsealVault, type VaultPayload } from './cryptoVault';
import type { ColorMode, LangCode, ThemePaletteId } from '../types';

// Exact blueprint validation patterns (synchronized with firebase-blueprint.json & firestore.rules)
export const HANDLE_REGEX = /^[a-z0-9_]{3,24}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CloudUserProfile {
  uid: string;
  handle: string;
  displayName: string;
  role: 'analyst';
  emailVerified: boolean;
  vaultSalt: string;
  vaultIv: string;
  vaultCiphertext: string;
  themePalette: ThemePaletteId;
  colorMode: ColorMode;
  lang: LangCode;
}

export interface PasswordStrength {
  score: number; // 0-4
  label: string;
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    digit: boolean;
    symbol: boolean;
  };
}

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export function evaluatePasswordStrength(pw: string): PasswordStrength {
  const checks = {
    length: pw.length >= 10,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const score = Math.min(4, Math.max(0, passed - (pw.length < 8 ? 2 : 1)));
  const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Fortress'];
  return { score, label: labels[score], checks };
}

// Local device convenience index mapping @handle -> email ONLY on this device
// (keeps public /handles/{handle} in Firestore strictly free of plaintext emails)
const LOCAL_HANDLE_MAP_KEY = 'tn_local_handles';

function saveLocalHandleEmail(handle: string, email: string) {
  try {
    const raw = localStorage.getItem(LOCAL_HANDLE_MAP_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[normalizeHandle(handle)] = email.trim().toLowerCase();
    localStorage.setItem(LOCAL_HANDLE_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage issues
  }
}

export function lookupLocalHandleEmail(handle: string): string | null {
  try {
    const raw = localStorage.getItem(LOCAL_HANDLE_MAP_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[normalizeHandle(handle)] || null;
  } catch {
    return null;
  }
}

export async function isHandleAvailable(rawHandle: string): Promise<boolean> {
  const handle = normalizeHandle(rawHandle);
  if (!HANDLE_REGEX.test(handle)) return false;
  const path = `handles/${handle}`;
  try {
    const snap = await getDoc(doc(db, 'handles', handle));
    return !snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function handleExists(rawHandle: string): Promise<boolean> {
  const handle = normalizeHandle(rawHandle);
  if (!HANDLE_REGEX.test(handle)) return false;
  try {
    const snap = await getDoc(doc(db, 'handles', handle));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `handles/${handle}`);
  }
}

function deriveCandidateHandle(email: string, uid: string): string {
  const prefix = email.split('@')[0] || 'analyst';
  const clean = prefix.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
  const base = clean.length >= 3 ? clean : `user_${uid.slice(0, 6).toLowerCase()}`;
  return base.slice(0, 24);
}

async function claimUniqueHandle(user: User, preferred?: string): Promise<string> {
  const base = normalizeHandle(preferred || deriveCandidateHandle(user.email || '', user.uid));
  const candidate = HANDLE_REGEX.test(base) ? base : `analyst_${user.uid.slice(0, 6).toLowerCase()}`;

  const tryList = [
    candidate,
    `${candidate.slice(0, 18)}_${user.uid.slice(0, 4).toLowerCase()}`,
    `tn_${user.uid.slice(0, 12).toLowerCase()}`,
  ];

  for (const h of tryList) {
    if (!HANDLE_REGEX.test(h)) continue;
    const snap = await getDoc(doc(db, 'handles', h));
    if (!snap.exists()) return h;
    if (snap.data()?.uid === user.uid) return h;
  }
  return `tn_${Date.now().toString(36).slice(-10)}`;
}

export async function loadUserProfile(uid: string): Promise<{
  profile: CloudUserProfile;
  vault: VaultPayload;
} | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as CloudUserProfile;
    const vault = await unsealVault(uid, {
      vaultSalt: data.vaultSalt,
      vaultIv: data.vaultIv,
      vaultCiphertext: data.vaultCiphertext,
    });
    return { profile: data, vault };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function provisionNewUserProfile(
  user: User,
  prefs: {
    handle?: string;
    displayName?: string;
    savedIds: string[];
    notes?: string;
    themePalette: ThemePaletteId;
    colorMode: ColorMode;
    lang: LangCode;
  }
): Promise<{ profile: CloudUserProfile; vault: VaultPayload }> {
  const handle = await claimUniqueHandle(user, prefs.handle);
  const displayName = (prefs.displayName || user.displayName || handle).trim().slice(0, 60) || handle;
  const vaultPayload: VaultPayload = {
    savedIds: prefs.savedIds.slice(0, 200),
    notes: (prefs.notes || '').slice(0, 12000),
    updatedAtIso: new Date().toISOString(),
  };
  const encrypted = await sealVault(user.uid, vaultPayload);

  const batch = writeBatch(db);
  const handleRef = doc(db, 'handles', handle);
  const userRef = doc(db, 'users', user.uid);

  batch.set(handleRef, {
    uid: user.uid,
    handle,
    createdAt: serverTimestamp(),
  });

  batch.set(userRef, {
    uid: user.uid,
    handle,
    displayName,
    role: 'analyst',
    emailVerified: Boolean(user.emailVerified),
    vaultSalt: encrypted.vaultSalt,
    vaultIv: encrypted.vaultIv,
    vaultCiphertext: encrypted.vaultCiphertext,
    themePalette: prefs.themePalette,
    colorMode: prefs.colorMode,
    lang: prefs.lang,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  if (user.email) saveLocalHandleEmail(handle, user.email);

  return {
    profile: {
      uid: user.uid,
      handle,
      displayName,
      role: 'analyst',
      emailVerified: Boolean(user.emailVerified),
      vaultSalt: encrypted.vaultSalt,
      vaultIv: encrypted.vaultIv,
      vaultCiphertext: encrypted.vaultCiphertext,
      themePalette: prefs.themePalette,
      colorMode: prefs.colorMode,
      lang: prefs.lang,
    },
    vault: vaultPayload,
  };
}

export async function signUpWithEmail(params: {
  handle: string;
  email: string;
  password: string;
  displayName?: string;
  savedIds: string[];
  themePalette: ThemePaletteId;
  colorMode: ColorMode;
  lang: LangCode;
}) {
  const handle = normalizeHandle(params.handle);
  if (!HANDLE_REGEX.test(handle)) {
    throw new Error('Username must be 3–24 characters using lowercase letters, numbers, or underscore.');
  }
  const email = params.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  const strength = evaluatePasswordStrength(params.password);
  if (params.password.length < 8 || strength.score < 2) {
    throw new Error('Please choose a stronger password (at least 8 characters with mixed case, numbers, or symbols).');
  }

  const available = await isHandleAvailable(handle);
  if (!available) {
    throw new Error(`@${handle} is already taken. Try another unique handle.`);
  }

  const cred = await createUserWithEmailAndPassword(auth, email, params.password);
  const displayName = (params.displayName || handle).trim().slice(0, 60);
  await updateProfile(cred.user, { displayName }).catch(() => undefined);
  await sendEmailVerification(cred.user).catch(() => undefined);

  const created = await provisionNewUserProfile(cred.user, {
    handle,
    displayName,
    savedIds: params.savedIds,
    themePalette: params.themePalette,
    colorMode: params.colorMode,
    lang: params.lang,
  });

  saveLocalHandleEmail(handle, email);
  return { user: cred.user, ...created };
}

export async function loginWithIdentifier(identifier: string, password: string) {
  const trimmed = identifier.trim();
  if (!trimmed || !password) {
    throw new Error('Enter your username or email and password.');
  }

  let emailToUse = trimmed;
  if (!trimmed.includes('@') || trimmed.startsWith('@')) {
    const cleanHandle = normalizeHandle(trimmed);
    const localEmail = lookupLocalHandleEmail(cleanHandle);
    if (localEmail) {
      emailToUse = localEmail;
    } else {
      const exists = await handleExists(cleanHandle);
      if (exists) {
        throw new Error(
          `@${cleanHandle} is recognized! For zero-PII protection, enter your registered email address once on this browser/device (or continue with Google).`
        );
      }
      throw new Error(`No account found for @${cleanHandle}.`);
    }
  }

  const cred = await signInWithEmailAndPassword(auth, emailToUse.toLowerCase(), password);
  const loaded = await loadUserProfile(cred.user.uid);
  if (loaded && cred.user.email) {
    saveLocalHandleEmail(loaded.profile.handle, cred.user.email);
  }
  return { user: cred.user, loaded };
}

export async function loginWithGoogle(prefs: {
  savedIds: string[];
  themePalette: ThemePaletteId;
  colorMode: ColorMode;
  lang: LangCode;
}) {
  const cred = await signInWithPopup(auth, googleProvider);
  let loaded = await loadUserProfile(cred.user.uid);
  if (!loaded) {
    loaded = await provisionNewUserProfile(cred.user, {
      displayName: cred.user.displayName || undefined,
      savedIds: prefs.savedIds,
      themePalette: prefs.themePalette,
      colorMode: prefs.colorMode,
      lang: prefs.lang,
    });
  } else if (cred.user.email) {
    saveLocalHandleEmail(loaded.profile.handle, cred.user.email);
  }
  return { user: cred.user, ...loaded };
}

export async function requestPasswordReset(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  let emailToUse = trimmed;
  if (!trimmed.includes('@') || trimmed.startsWith('@')) {
    const localEmail = lookupLocalHandleEmail(trimmed);
    if (!localEmail) {
      throw new Error('Enter your registered email address so we can send a reset link.');
    }
    emailToUse = localEmail;
  }
  if (!EMAIL_REGEX.test(emailToUse)) {
    throw new Error('Please enter a valid email address.');
  }
  await sendPasswordResetEmail(auth, emailToUse.toLowerCase());
  return emailToUse.toLowerCase();
}

export async function syncCloudVault(
  user: User,
  profile: CloudUserProfile,
  vault: VaultPayload,
  prefs: { themePalette: ThemePaletteId; colorMode: ColorMode; lang: LangCode; rotateSalt?: boolean }
) {
  const encrypted = await sealVault(
    user.uid,
    {
      savedIds: vault.savedIds.slice(0, 200),
      notes: vault.notes.slice(0, 12000),
      updatedAtIso: new Date().toISOString(),
    },
    prefs.rotateSalt ? undefined : profile.vaultSalt
  );

  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      vaultSalt: encrypted.vaultSalt,
      vaultIv: encrypted.vaultIv,
      vaultCiphertext: encrypted.vaultCiphertext,
      themePalette: prefs.themePalette,
      colorMode: prefs.colorMode,
      lang: prefs.lang,
      displayName: profile.displayName.slice(0, 60),
      emailVerified: Boolean(user.emailVerified),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return encrypted;
}

export async function logoutUser() {
  await signOut(auth);
}

export function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Incorrect email/username or password. Please verify and try again.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email address. Try logging in instead.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Google Sign-In is ready now!';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many failed attempts. Please wait a moment and try again.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password is too weak. Use at least 8–10 characters with mixed case, numbers, and symbols.';
  }
  return raw.replace(/^Firebase:\s*/i, '');
}
