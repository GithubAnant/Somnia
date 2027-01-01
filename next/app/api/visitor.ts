import 'server-only';
import {createHash, randomUUID} from 'node:crypto';
import {NextRequest, NextResponse} from 'next/server';
import {database} from '../server';

// Totals: social/{dream}. One vote per browser: social/{dream}/votes/{voter}. Comments: comments/{id}.
type Totals = {score?: number; count?: number};
export const visitor = (req: NextRequest) => req.cookies.get('somnia-id')?.value;
export function voter(req: NextRequest, id: string) {
  return createHash('sha256').update(id + ':' + (visitor(req) ?? '')).digest('hex');
}
export async function summaries(req: NextRequest, ids: string[]) {
  const db = database();
  const totals = ids.map(id => db.doc(`social/${id}`));
  const votes = visitor(req) ? ids.map(id => db.doc(`social/${id}/votes/${voter(req, id)}`)) : [];
  const docs = await db.getAll(...totals, ...votes);
  return Object.fromEntries(ids.map((id, i) => {
    const {score = 0, count = 0} = (docs[i].data() ?? {}) as Totals;
    return [id, {score, count, mine: docs[ids.length + i]?.get('value') ?? 0}];
  }));
}
export function response(req: NextRequest, data: unknown) {
  const res = NextResponse.json(data, {headers: {'Cache-Control': 'private, no-store'}});
  if (!visitor(req)) res.cookies.set('somnia-id', randomUUID(), {
    httpOnly: true, sameSite: 'strict', secure: req.nextUrl.protocol === 'https:', maxAge: 31536000, path: '/',
  });
  return res;
}
