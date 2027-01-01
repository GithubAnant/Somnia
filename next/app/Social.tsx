'use client';

import {useEffect, useRef, useState} from 'react';
import styles from './Social.module.css';

type Stats = {score:number; mine:number; count:number};
type Reply = {id:number; body:string};
const endpoint = '/api/social';

async function request(url:string, options?:RequestInit) {
  const result = await fetch(url,options);
  if (!result.ok) throw new Error('Request failed');
  return result.json();
}

export function Moon() {
  return <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
    <circle cx="14" cy="14" r="14" fill="#23415a"/>
    <path d="M18 18a7 7 0 0 1-8-10 7 7 0 1 0 8 10Z" fill="#c8e6ff"/>
    <path d="M18 6v6m-3-3h6" stroke="white" strokeLinecap="round"/>
  </svg>;
}

export function useStats(ids:string) {
  const [stats,setStats] = useState<Record<string,Stats>>({});
  useEffect(()=>{
    if (!ids) return;
    const controller = new AbortController();
    const keys = ids.split(',');
    async function load() {
      for(let i=0;i<keys.length;i+=50) {
        const query = new URLSearchParams();
        keys.slice(i,i+50).forEach(id=>query.append('id',id));
        const result = await request(endpoint+'?'+query,{signal:controller.signal});
        setStats(current=>({...current,...result}));
      }
    }
    load().catch(()=>{});
    return ()=>controller.abort();
  },[ids]);
  return stats;
}

export default function Social({id, initial}:{id:string;initial?:Stats}) {
  const [local,setLocal] = useState<Stats>();
  const stats = local ?? initial;
  const [open,setOpen] = useState(false);
  const [replies,setReplies] = useState<Reply[]>([]);
  const [draft,setDraft] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [loaded,setLoaded] = useState(false);
  const nonce = useRef('');
  async function read(before?:number) {
    const rows = await request(endpoint+'?comments&id='+encodeURIComponent(id)+(before?'&before='+before:''));
    setReplies(old=>before?[...old,...rows]:rows);
    setLoaded(true);
  }
  async function run(action:()=>Promise<void>, message:string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await action(); } catch { setError(message); } finally { setBusy(false); }
  }
  function post(data:object):Promise<Stats> {
    return request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,...data})});
  }
  // Show votes at once and save them in order. The last click wins; a failed save restores the last saved vote.
  const wanted = useRef<number|null>(null);
  const savingVote = useRef(false);
  async function vote(direction:number) {
    if (!stats) return;
    const next = stats.mine===direction?0:direction;
    setLocal({...stats,mine:next,score:stats.score-stats.mine+next});
    setError('');
    wanted.current = next;
    if (savingVote.current) return;
    savingVote.current = true;
    let saved = stats;
    try {
      while (wanted.current !== null) {
        const value:number = wanted.current;
        wanted.current = null;
        saved = await post({vote:value});
      }
    } catch { wanted.current = null; setError('Vote not saved. Try again.'); }
    savingVote.current = false;
    setLocal(current=>({...saved,count:Math.max(saved.count,current?.count??0)}));
  }
  function arrow(direction:number) {
    return <button aria-label={direction===1?'Upvote':'Downvote'} aria-pressed={stats?.mine===direction}
      disabled={!stats} onClick={()=>vote(direction)}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden style={{transform:direction===1?'':'rotate(180deg)'}}>
        <path d="M8 20v-8H4l8-9 8 9h-4v8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill={stats?.mine===direction?"currentColor":"none"} strokeLinecap="round"/>
      </svg>
    </button>;
  }
  return <div className={styles.social}>
    <div className={styles.actions}>
      <div className={styles.votes} role="group" aria-label="Vote">{arrow(1)}<output aria-label="Score">{stats?.score ?? '–'}</output>{arrow(-1)}</div>
      <button aria-expanded={open} onClick={()=>{
        setOpen(!open);
        if (!open) run(()=>read(),'Comments didn’t load. Close and reopen to try again.');
      }}>
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden fill="currentColor">
          <path d="M21.5 11.5c0 4.8-4.2 8.5-9.5 8.5-1.5 0-2.9-.3-4.1-.8L3 21l1.3-4.7a7.8 7.8 0 0 1-1.8-4.8C2.5 6.7 6.7 3 12 3s9.5 3.7 9.5 8.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"/>
          {[8,12,16].map(x=><circle key={x} cx={x} cy="11.5" r="1.1"/>)}
        </svg>
        {stats?.count ? `${stats.count} ${stats.count===1?'comment':'comments'}` : 'Comment'}
      </button>
    </div>
    {open && <section className={styles.thread} aria-label="Comments">
      <form onSubmit={event=>{
        event.preventDefault();
        if (!draft.trim()) return;
        run(async()=>{
          nonce.current ||= crypto.randomUUID();
          const {count} = await post({body:draft,nonce:nonce.current});
          setLocal(current=>({...(current ?? stats ?? {score:0,mine:0}),count}));
          setDraft(''); nonce.current='';
          await read();
        },'Comment not posted. Try again.');
      }}>
        <textarea aria-label="Anonymous comment" placeholder="Add a comment…" maxLength={1000}
          rows={1} value={draft} readOnly={busy} onChange={e=>{nonce.current='';setDraft(e.target.value)}}/>
        <footer><span>Posting anonymously</span><button disabled={!draft.trim() || busy}>Post</button></footer>
      </form>
      {loaded && !replies.length && <p className={styles.empty}>No comments yet.</p>}
      {replies.map(reply=><article key={reply.id}>
        <Moon />
        <div><strong>Anonymous</strong><p>{reply.body}</p></div>
      </article>)}
      {replies.length>0 && replies.length<(stats?.count??0) &&
        <button disabled={busy} onClick={()=>run(()=>read(replies.at(-1)?.id),'Older comments didn’t load. Try again.')}>Older comments</button>}
    </section>}
    {error && <p className={styles.error} role="alert">{error}</p>}
  </div>;
}
