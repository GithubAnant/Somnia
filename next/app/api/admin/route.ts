import {FieldValue, type DocumentSnapshot} from 'firebase-admin/firestore';
import {NextRequest} from 'next/server';
import {sameOrigin, setup, setupOptions, signedIn, signIn, signInOptions, signOut} from '../../admin/auth';
import {database, validId} from '../../server';
import {allowed, limited} from '../limits';

const reply = (data: unknown, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store'}});
const millis = (doc: DocumentSnapshot, field: string) => doc.get(field)?.toMillis?.() ?? null;

async function list() {
  const db = database();
  // ponytail: newest 500 of each, add paging when Somnia outgrows it.
  const [dreams, comments, removed, totals] = await Promise.all([
    db.collection('dreams').orderBy('timestamp', 'desc').limit(500).get(),
    db.collection('comments').orderBy('at', 'desc').limit(500).get(),
    db.collection('removed').orderBy('removedAt', 'desc').limit(500).get(),
    db.collection('social').get(),
  ]);
  const social = new Map(totals.docs.map(doc => [doc.id, doc]));
  return {
    dreams: dreams.docs.map(doc => ({id: doc.id, text: String(doc.get('text') ?? ''), at: millis(doc, 'timestamp'),
      score: social.get(doc.id)?.get('score') ?? 0, count: social.get(doc.id)?.get('count') ?? 0})),
    comments: comments.docs.map(doc => ({id: doc.id, text: String(doc.get('body') ?? ''), at: millis(doc, 'at'), dream: doc.get('dream')})),
    removed: removed.docs.map(doc => ({id: doc.id, kind: doc.get('kind'), text: String(doc.get('data.text') ?? doc.get('data.body') ?? ''), at: millis(doc, 'removedAt')})),
  };
}

/** Move a dream or comment out of public view, or back. Nothing is destroyed. */
async function move(kind: 'dreams' | 'comments', id: string, restore: boolean) {
  const db = database();
  const live = db.doc(`${kind}/${id}`), removed = db.doc(`removed/${kind}_${id}`);
  return db.runTransaction(async tx => {
    const from = await tx.get(restore ? removed : live);
    if (!from.exists) return false;
    const data = restore ? from.get('data') : from.data()!;
    if (restore) { tx.create(live, data); tx.delete(removed); }
    else { tx.set(removed, {kind, data, removedAt: FieldValue.serverTimestamp()}); tx.delete(live); }
    if (kind === 'comments') tx.set(db.doc(`social/${data.dream}`), {count: FieldValue.increment(restore ? 1 : -1)}, {merge: true});
    return true;
  });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req.headers.get('origin')) || req.headers.get('content-type') !== 'application/json') return reply({}, 403);
  if (!allowed('admin', 120)) return limited();
  const length = Number(req.headers.get('content-length'));
  if (!length || length > 16384) return reply({}, 413);
  const body = await req.json().catch(() => null);
  try {
    switch (body?.action) {
      case 'sign-in-options': return reply(await signInOptions());
      case 'sign-in': return await signIn(body.response) ? reply({}) : reply({}, 401);
      case 'setup-options': { const options = await setupOptions(body.code); return options ? reply(options) : reply({}, 401); }
      case 'setup': return await setup(body.code, body.response) ? reply({}) : reply({}, 401);
    }
    // Everything below needs a signed-in owner.
    if (!await signedIn()) return reply({}, 401);
    switch (body?.action) {
      case 'sign-out': await signOut(); return reply({});
      case 'list': return reply(await list());
      case 'remove':
      case 'restore':
        if (!validId(body.id) || !['dreams', 'comments'].includes(body.kind)) return reply({}, 400);
        return await move(body.kind, body.id, body.action === 'restore') ? reply({}) : reply({}, 404);
    }
    return reply({}, 400);
  } catch {
    return reply({}, ['sign-in', 'setup'].includes(body?.action) ? 401 : 503);
  }
}
