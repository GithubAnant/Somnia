import { getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const app = getApps()[0] ?? initializeApp(JSON.parse(process.env.NEXT_PUBLIC_FIREBASE_CONFIG!));
export const db = getFirestore(app);
