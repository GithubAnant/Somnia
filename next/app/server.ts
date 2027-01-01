import 'server-only';
import {cert, getApps, initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';

// Server only. Public browsers go through firestore.rules; this key bypasses them.
export function database() {
  const app = getApps()[0] ?? (process.env.FIRESTORE_EMULATOR_HOST
    ? initializeApp({projectId: 'demo-somnia'})
    : initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT!))}));
  return getFirestore(app);
}

export const validId = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,150}$/.test(id);
