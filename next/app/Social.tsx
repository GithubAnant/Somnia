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
  const [error,setError] = useState(false);
  const nonce = useRef('');
  async function read(before?:number) {
    const rows = await request(endpoint+'?comments&id='+encodeURIComponent(id)+(before?'&before='+before:''));
    setReplies(old=>before?[...old,...rows]:rows);
  }
  async function run(action:()=>Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try { await action(); } catch { setError(true); } finally { setBusy(false); }
  }
  async function save(data:object) {
    const updated = await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,...data})});
    setLocal(updated);
  }
  function arrow(direction:number) {
    return <button aria-label={direction===1?'Upvote':'Downvote'} aria-pressed={stats?.mine===direction}
      disabled={busy || !stats} onClick={()=>run(()=>save({vote:stats?.mine===direction?0:direction}))}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden style={{transform:direction===1?'':'rotate(180deg)'}}>
        <path d="M12 20V4m-7 7 7-7 7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>;
  }
  return <div className={styles.social}>
    <div className={styles.actions}>
      {arrow(1)}<output aria-label="Score">{stats?.score ?? '–'}</output>{arrow(-1)}
      <button aria-expanded={open} disabled={busy} onClick={()=>{
        setOpen(!open);
        if (!open) run(()=>read());
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M4 4h16v13H9l-5 4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"/></svg>
        {stats?.count || ''} {stats?.count===1?'Comment':'Comments'}
      </button>
    </div>
    {open && <>
      <form onSubmit={event=>{
        event.preventDefault();
        if (!draft.trim()) return;
        run(async()=>{
          nonce.current ||= crypto.randomUUID();
          await save({body:draft,nonce:nonce.current});
          setDraft(''); nonce.current='';
          await read();
        });
      }}>
        <textarea aria-label="Anonymous comment" placeholder="Comment anonymously…" maxLength={1000}
          rows={2} value={draft} disabled={busy} onChange={e=>{nonce.current='';setDraft(e.target.value)}}/>
        <button disabled={!draft.trim() || busy}>Post</button>
      </form>
      {replies.map(reply=><p key={reply.id}><strong>Anonymous</strong>{reply.body}</p>)}
      {replies.length>0 && replies.length<(stats?.count??0) &&
        <button disabled={busy} onClick={()=>run(()=>read(replies.at(-1)?.id))}>Older comments</button>}
    </>}
    {error && <span role="alert">Couldn’t update. Please try again.</span>}
  </div>;
}
