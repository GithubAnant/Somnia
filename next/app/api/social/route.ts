import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

let connection: DatabaseSync | undefined;
function database() {
  if (connection) return connection;
  mkdirSync('.data', {recursive:true, mode:0o700});
  const db = new DatabaseSync('.data/social.sqlite');
  db.exec(`
    PRAGMA busy_timeout=3000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS votes (
      dream TEXT NOT NULL, voter TEXT NOT NULL, value INTEGER NOT NULL CHECK(value IN (-1,1)),
      PRIMARY KEY(dream,voter)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY, dream TEXT NOT NULL, body TEXT NOT NULL, nonce TEXT UNIQUE NOT NULL
    );
    CREATE INDEX IF NOT EXISTS discussion ON comments(dream,id);
  `);
  connection = db;
  return db;
}

const valid = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,150}$/.test(id);
function voter(req: NextRequest, id: string) {
  return createHash('sha256').update(id + ':' + (req.cookies.get('somnia-id')?.value ?? '')).digest('hex');
}
function summary(req: NextRequest, id: string) {
  return database().prepare(`SELECT coalesce(sum(value),0) score,
    coalesce(sum(CASE WHEN voter=? THEN value ELSE 0 END),0) mine,
    (SELECT count(*) FROM comments WHERE dream=?) count FROM votes WHERE dream=?`).get(voter(req,id),id,id);
}
function response(req: NextRequest, data: unknown) {
  const res = NextResponse.json(data,{headers:{'Cache-Control':'private, no-store'}});
  if (!req.cookies.has('somnia-id')) res.cookies.set('somnia-id',randomUUID(),{
    httpOnly:true,sameSite:'strict',secure:req.nextUrl.protocol==='https:',maxAge:31536000,path:'/'
  });
  return res;
}
export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const ids = params.getAll('id');
  if (!ids.length || ids.length > 50 || !ids.every(valid)) return new Response(null,{status:400});
  if (params.has('comments')) {
    const before = Number(params.get('before') ?? Number.MAX_SAFE_INTEGER);
    if (!Number.isSafeInteger(before)) return new Response(null,{status:400});
    return response(req,database().prepare('SELECT id,body FROM comments WHERE dream=? AND id<? ORDER BY id DESC LIMIT 30').all(ids[0],before));
  }
  return response(req,Object.fromEntries(ids.map(id=>[id,summary(req,id)])));
}
export async function POST(req: NextRequest) {
  if (!req.cookies.has('somnia-id') || req.headers.get('origin') !== req.nextUrl.protocol + '//' + req.headers.get('host') ||
      req.headers.get('content-type') !== 'application/json') return new Response(null,{status:403});
  const data = await req.json().catch(()=>null);
  if (!valid(data?.id)) return new Response(null,{status:400});
  const {id, vote, body, nonce} = data;
  const db = database();
  if (vote === 0) {
    db.prepare('DELETE FROM votes WHERE dream=? AND voter=?').run(id,voter(req,id));
  } else if (vote === 1 || vote === -1) {
    db.prepare('INSERT INTO votes VALUES(?,?,?) ON CONFLICT(dream,voter) DO UPDATE SET value=excluded.value').run(id,voter(req,id),vote);
  } else if (typeof body === 'string' && body.trim() && body.length <= 1000 && valid(nonce)) {
    db.prepare('INSERT OR IGNORE INTO comments(dream,body,nonce) VALUES(?,?,?)').run(id,body.trim(),nonce);
  } else return new Response(null,{status:400});
  return response(req,summary(req,id));
}
