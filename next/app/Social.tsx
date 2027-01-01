'use client';

import {useEffect, useRef, useState} from 'react';
import {pfp} from './pfp';
import styles from './Social.module.css';

type Stats = {score:number; mine:number; count:number};
type Reply = {id:string; body:string};
const endpoint = '/api/social';

async function request(url:string, options?:RequestInit) {
  const result = await fetch(url,options);
  if (!result.ok) throw new Error('Request failed');
  return result.json();
}

export function Pfp({seed}:{seed:string}) {
  return <svg className={styles.pfp} viewBox="0 0 64 64" aria-hidden dangerouslySetInnerHTML={{__html:pfp(seed)}}/>;
}

// null means the votes couldn't be loaded, so the buttons still show.
export type AllStats = Record<string,Stats|null>;

export function useStats(ids:string, preview?:AllStats) {
  const [loaded,setLoaded] = useState<AllStats>({});
  const stats = {...preview,...loaded};
  const missing = ids.split(',').filter(id=>id && !(id in stats)).join(',');
  useEffect(()=>{
    if (!missing) return;
    const controller = new AbortController();
    const keys = missing.split(',').slice(0,50); // The rest follow when these arrive.
    const query = new URLSearchParams(keys.map(id=>['id',id]));
    request(endpoint+'?'+query,{signal:controller.signal})
      .catch(()=>Object.fromEntries(keys.map(id=>[id,null])))
      .then(result=>{ if (!controller.signal.aborted) setLoaded(current=>({...current,...result})); });
    return ()=>controller.abort();
  },[missing]);
  return stats;
}

export default function Social({id, initial}:{id:string;initial?:Stats|null}) {
  const [local,setLocal] = useState<Stats>();
  const stats = local ?? initial ?? undefined;
  const [open,setOpen] = useState(false);
  const [opened,setOpened] = useState(false); // Stays mounted after the first open, so closing can animate.
  const loading = useRef<Promise<void>|null>(null);
  const [replies,setReplies] = useState<Reply[]>([]);
  const [draft,setDraft] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const nonce = useRef('');
  async function read(before?:string) {
    const rows = await request(endpoint+'?comments&id='+encodeURIComponent(id)+(before?'&before='+encodeURIComponent(before):''));
    setReplies(old=>before?[...old,...rows]:rows);
  }
  // Starts when the pointer reaches the button, so comments are usually there by the click.
  function load() {
    if (!stats?.count) return;
    loading.current ??= read().catch(()=>setError('Comments didn’t load. Close and reopen to try again.')).finally(()=>{loading.current=null});
  }
  async function run(action:()=>Promise<void>, message:string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await action(); } catch { setError(message); } finally { setBusy(false); }
  }
  function post(data:object):Promise<Stats & {comment:string}> {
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
    <div className={styles.actions} data-ready={initial!==undefined || !!local}>
      <div className={styles.votes} role="group" aria-label="Vote">{arrow(1)}<output aria-label="Score">{stats?.score ?? '–'}</output>{arrow(-1)}</div>
      <button aria-expanded={open} onPointerEnter={()=>{if (!open && !replies.length) load()}} onClick={()=>{
        setOpened(true);
        setOpen(!open);
        setError('');
        if (!open) load();
      }}>
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden fill="currentColor">
          <path d="M21.5 11.5c0 4.8-4.2 8.5-9.5 8.5-1.5 0-2.9-.3-4.1-.8L3 21l1.3-4.7a7.8 7.8 0 0 1-1.8-4.8C2.5 6.7 6.7 3 12 3s9.5 3.7 9.5 8.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"/>
          {[8,12,16].map(x=><circle key={x} cx={x} cy="11.5" r="1.1"/>)}
        </svg>
        {stats?.count ? `${stats.count} ${stats.count===1?'comment':'comments'}` : 'Comment'}
      </button>
    </div>
    {opened && <section className={styles.thread} data-open={open} inert={!open} aria-label="Comments"><div>
      <form onSubmit={event=>{
        event.preventDefault();
        if (!draft.trim()) return;
        run(async()=>{
          nonce.current ||= crypto.randomUUID();
          const {count,comment} = await post({body:draft,nonce:nonce.current});
          setLocal(current=>({...(current ?? stats ?? {score:0,mine:0}),count}));
          setDraft(''); nonce.current='';
          setReplies(old=>old.some(reply=>reply.id===comment)?old:[{id:comment,body:draft.trim()},...old]);
        },'Comment not posted. Try again.');
      }}>
        <textarea aria-label="Anonymous comment" placeholder="Comment anonymously…" maxLength={1000}
          rows={1} value={draft} readOnly={busy} enterKeyHint="send"
          onChange={e=>{nonce.current='';setDraft(e.target.value)}}
          onKeyDown={e=>{
            // Enter sends, Shift+Enter adds a line. Leave Enter alone while a language keyboard is composing.
            if (e.key!=='Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }}/>
        <button aria-label="Post comment" disabled={!draft.trim() || busy}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </button>
      </form>
      {replies.map(reply=><article key={reply.id}><div>
        <Pfp seed={id+':'+reply.id} />
        <div><strong>Anonymous</strong><p>{reply.body}</p></div>
      </div></article>)}
      {replies.length>0 && replies.length<(stats?.count??0) &&
        <button disabled={busy} onClick={()=>run(()=>read(replies.at(-1)?.id),'Older comments didn’t load. Try again.')}>Older comments</button>}
    </div></section>}
    {error && <p className={styles.error} role="alert">{error}</p>}
  </div>;
}
