import { initializeApp } from 'firebase/app';
import {
  Auth,
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const ADMIN_EMAIL = 'minamina7320006@gmail.com';
export const ADMIN_EMAILS = [
  'minamina7320006@gmail.com',
  'mmmi10na1010@gmail.com',
];

const ADMIN_SESSION_STORAGE_KEY = 'egyflix_admin_session';
const ALLOWED_ADMIN_USER_HASHES = new Set([
  '267dca41af1063b40138bd43e77a13474982bab28d81978cd5ed72133e603287', // egyflix
  'e73c700f754a1bf8e45602f4ea5837b71e9f3d206d44f7131a7ef421b03a28cf', // egy flix
  '244f2b83ec49c400291689460f9ab4c43ffc5a74fcfc2d55dabdfa6e284c747b', // admin egyflix
]);
const ADMIN_PASSWORD_SHA256 =
  'b32604597b5c6ec41378b52f78e8ac62e346423541c07184550ebd7ca1486b93';

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
function createFirebaseAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createFirebaseAuth();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return '';
}

export function isAuthorizedGoogleAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  return Boolean(user.emailVerified) && ADMIN_EMAILS.includes(user.email.toLowerCase());
}

export function isPasswordAdminLoggedIn(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

export async function verifyPasswordAdminLogin(
  username: string,
  password: string
): Promise<boolean> {
  const cleanUser = username.trim().toLowerCase();
  const [userHash, passHash] = await Promise.all([
    sha256Hex(cleanUser),
    sha256Hex(password),
  ]);
  if (ALLOWED_ADMIN_USER_HASHES.has(userHash) && passHash === ADMIN_PASSWORD_SHA256) {
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, 'true');
      window.dispatchEvent(new Event('egyflix-admin-auth-changed'));
    } catch {
      // ignore
    }
    return true;
  }
  return false;
}

export function logoutPasswordAdmin(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
      window.dispatchEvent(new Event('egyflix-admin-auth-changed'));
    }
  } catch {
    // ignore
  }
}

export function isAnyAdminSession(): boolean {
  return isPasswordAdminLoggedIn() || isAuthorizedGoogleAdmin(auth.currentUser);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'egyflix_site_settings', 'ads'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

void testConnection();
