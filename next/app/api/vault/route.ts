import {allowed, limited} from '../limits';
import { unstable_cache } from 'next/cache';
import { NextRequest } from 'next/server';
import { response, summaries } from '../visitor';

const firstPage = unstable_cache(async () => {
  const { projectId } = JSON.parse(process.env.NEXT_PUBLIC_FIREBASE_CONFIG!);
  // Use the public reader's permissions. Cache only the text shown in the vault.
  const url = new URL(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/dreams`);
  url.searchParams.set('pageSize', '20');
  url.searchParams.set('orderBy', 'timestamp desc');
  url.searchParams.set('mask.fieldPaths', 'text');
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Vault unavailable');
  const { documents = [] } = await response.json();
  return documents.map((doc: { name: string; fields?: { text?: { stringValue?: string } } }) => ({
    id: doc.name.split('/').pop(),
    text: doc.fields?.text?.stringValue ?? '',
  }));
}, ['somnia-newest-page', process.env.NEXT_PUBLIC_FIREBASE_CONFIG ?? ''], { revalidate: 30 });

// Votes come with the dreams, so each card appears complete. Only the dream text is shared between visitors.
export async function GET(req: NextRequest) {
  if (!allowed('vault', 300)) return limited();
  try {
    const dreams: { id: string; text: string }[] = await firstPage();
    const stats = dreams.length ? await summaries(req, dreams.map(dream => dream.id)).catch(() => ({})) : {};
    return response(req, { dreams, stats });
  } catch {
    return new Response(null, { status: 503 });
  }
}
