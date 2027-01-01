import {allowed, limited} from '../limits';
import { unstable_cache } from 'next/cache';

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

export async function GET() {
  if (!allowed('vault', 300)) return limited();
  try {
    return Response.json(await firstPage(), {
      headers: { 'Cache-Control': 'private, max-age=15' },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
