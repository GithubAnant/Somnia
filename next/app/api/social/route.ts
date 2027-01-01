import {allowed, limited} from '../limits';
import {database, validId} from '../../server';
import {createHash, randomUUID} from 'node:crypto';
import {FieldValue} from 'firebase-admin/firestore';
import {NextRequest, NextResponse} from 'next/server';

// Totals: social/{dream}. One vote per browser: social/{dream}/votes/{voter}. Comments: comments/{id}.
type Totals = {score?: number; count?: number};
const visitor = (req: NextRequest) => req.cookies.get('somnia-id')?.value;
function voter(req: NextRequest, id: string) {
  return createHash('sha256').update(id + ':' + (visitor(req) ?? '')).digest('hex');
}
async function summaries(req: NextRequest, ids: string[]) {
  const db = database();
  const totals = ids.map(id => db.doc(`social/${id}`));
  const votes = visitor(req) ? ids.map(id => db.doc(`social/${id}/votes/${voter(req, id)}`)) : [];
  const docs = await db.getAll(...totals, ...votes);
  return Object.fromEntries(ids.map((id, i) => {
    const {score = 0, count = 0} = (docs[i].data() ?? {}) as Totals;
    return [id, {score, count, mine: docs[ids.length + i]?.get('value') ?? 0}];
  }));
}
function response(req: NextRequest, data: unknown) {
  const res = NextResponse.json(data, {headers: {'Cache-Control': 'private, no-store'}});
  if (!visitor(req)) res.cookies.set('somnia-id', randomUUID(), {
    httpOnly: true, sameSite: 'strict', secure: req.nextUrl.protocol === 'https:', maxAge: 31536000, path: '/',
  });
  return res;
}
const refuse = (status: number) => new Response(null, {status});
// Held in memory for a minute at most, never stored.
const address = (req: NextRequest) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';

export async function GET(req: NextRequest) {
  if (!allowed('reads:' + address(req), 120)) return limited();
  const params = req.nextUrl.searchParams;
  const ids = params.getAll('id');
  if (!ids.length || ids.length > 50 || !ids.every(validId)) return refuse(400);
  try {
    if (!params.has('comments')) return response(req, await summaries(req, ids));
    const before = params.get('before');
    if (before !== null && !validId(before)) return refuse(400);
    const comments = database().collection('comments');
    let query = comments.where('dream', '==', ids[0]).orderBy('at', 'desc').limit(30);
    if (before) {
      const last = await comments.doc(before).get();
      if (!last.exists) return refuse(400);
      query = query.startAfter(last);
    }
    const {docs} = await query.get();
    return response(req, docs.map(doc => ({id: doc.id, body: doc.get('body')})));
  } catch {
    return refuse(503);
  }
}

export async function POST(req: NextRequest) {
  if (!visitor(req) || req.headers.get('origin') !== req.nextUrl.protocol + '//' + req.headers.get('host') ||
      req.headers.get('content-type') !== 'application/json') return refuse(403);
  if (!allowed('writes:' + address(req), 60) || !allowed(voter(req, 'writes'), 40)) return limited();
  const length = Number(req.headers.get('content-length'));
  if (!length || length > 8192) return refuse(413);
  const data = await req.json().catch(() => null);
  if (!validId(data?.id)) return refuse(400);
  const {id, vote, body, nonce} = data;
  const comment = typeof body === 'string' && body.trim().length > 0 && body.length <= 1000 && validId(nonce);
  const voting = [-1, 0, 1].includes(vote);
  if (!(comment && Object.keys(data).length === 3 && vote === undefined ||
        voting && Object.keys(data).length === 2)) return refuse(400);
  if (comment && (!allowed(voter(req, 'comments'), 8) || !allowed('comments:' + address(req), 15))) return limited();

  const db = database();
  const total = db.doc(`social/${id}`);
  const dream = db.doc(`dreams/${id}`);
  const ref = voting ? total.collection('votes').doc(voter(req, id)) : db.doc(`comments/${voter(req, id + ':' + nonce)}`);
  try {
    const found = await db.runTransaction(async tx => {
      const [target, old] = await tx.getAll(dream, ref);
      if (!target.exists) return false;
      if (voting) {
        const change = vote - (old.get('value') ?? 0);
        if (!change) return true;
        if (vote) tx.set(ref, {value: vote}); else tx.delete(ref);
        tx.set(total, {score: FieldValue.increment(change)}, {merge: true});
      } else if (!old.exists) { // A retried comment has the same ID, so it is only saved once.
        tx.set(ref, {dream: id, body: body.trim(), at: FieldValue.serverTimestamp()});
        tx.set(total, {count: FieldValue.increment(1)}, {merge: true});
      }
      return true;
    });
    if (!found) return refuse(404);
    return response(req, (await summaries(req, [id]))[id]);
  } catch {
    return refuse(503);
  }
}
