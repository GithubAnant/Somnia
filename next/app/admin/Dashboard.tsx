'use client';

import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {Pfp} from '../Social';
import {call} from './call';
import styles from './admin.module.css';

type Kind = 'dreams' | 'comments';
type Row = {id: string; text: string; at: number | null; score?: number; count?: number; dream?: string; kind?: Kind};
type Data = {dreams: Row[]; comments: Row[]; removed: Row[]};
type Tab = keyof Data;
const tabs: [Tab, string][] = [['dreams', 'Dreams'], ['comments', 'Comments'], ['removed', 'Removed']];
const nouns = {dreams: ['dream', 'dreams'], comments: ['comment', 'comments'], removed: ['removed', 'removed']};
const sorts = {newest: 'Newest', votes: 'Top voted', comments: 'Most comments'};
const day = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const exact = new Intl.DateTimeFormat('en-GB', {dateStyle: 'full', timeStyle: 'short'});
const ago = new Intl.RelativeTimeFormat('en-GB', {numeric: 'auto'});
const WEEK = 7 * 864e5;

function When({at}: {at: number | null}) {
  if (!at) return null;
  const minutes = Math.round((at - Date.now()) / 6e4);
  const text = minutes > -1 ? 'just now' : minutes > -60 ? ago.format(minutes, 'minute') : minutes > -1440 ? ago.format(Math.round(minutes / 60), 'hour')
    : minutes > -10080 ? ago.format(Math.round(minutes / 1440), 'day') : day.format(at);
  return <time dateTime={new Date(at).toISOString()} title={exact.format(at)}>{text}</time>;
}

function Text({children}: {children: string}) {
  const [open, setOpen] = useState(false);
  const long = children.length > 420 || children.split('\n').length > 6;
  return <>
    <p className={long && !open ? `${styles.text} ${styles.clamp}` : styles.text}>{children}</p>
    {long && <button className={styles.more} onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}</button>}
  </>;
}

const icons = {
  remove: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.5 11v5M13.5 11v5',
  restore: 'M4 10h10a5.5 5.5 0 0 1 0 11H9M4 10l4.5-4.5M4 10l4.5 4.5',
  vote: 'M8 20v-8H4l8-9 8 9h-4v8z',
  comment: 'M21 11.5c0 4.5-4 8-9 8-1.4 0-2.7-.3-3.9-.8L3.5 20.5l1.2-4.3A7.4 7.4 0 0 1 3 11.5c0-4.5 4-8 9-8s9 3.5 9 8Z',
};
const Icon = ({name}: {name: keyof typeof icons}) => <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden>
  <path d={icons[name]} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>;

export default function Dashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<Tab>('dreams');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<keyof typeof sorts>('newest');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<{kind: Kind; id: string} | null>(null);
  const timer = useRef(0);
  const [asking, setAsking] = useState<{kind: Kind; id: string; text: string} | null>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const ask = (kind: Kind, id: string, text: string) => { setAsking({kind, id, text}); confirm.current?.showModal(); };

  async function run(key: string, work: () => Promise<unknown>, done?: () => void) {
    setBusy(key);
    setError('');
    try { await work(); setData(await call('list')); done?.(); }
    catch (cause) {
      if ((cause as {status?: number}).status === 401) return location.reload();
      setError('That didn’t work. Try again.');
    }
    setBusy('');
  }
  useEffect(() => { run('load', async () => {}); return () => clearTimeout(timer.current); }, []);

  const remove = (kind: Kind, id: string) => run(id, () => call('remove', {kind, id}), () => {
    setUndo({kind, id});
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUndo(null), 8000);
  });
  const restore = (kind: Kind, id: string) => run(id, () => call('restore', {kind, id}), () => setUndo(null));

  const wanted = search.trim().toLowerCase();
  const rows = data?.[tab].filter(row => row.text.toLowerCase().includes(wanted));
  if (tab === 'dreams' && sort !== 'newest') rows?.sort((a, b) => sort === 'votes' ? b.score! - a.score! : b.count! - a.count!);
  const fresh = data && tab !== 'removed' ? data[tab].filter(row => row.at && row.at > Date.now() - WEEK).length : 0;
  const total = data?.[tab].length ?? 0;
  const dreamText = new Map(data?.dreams.map(dream => [dream.id, dream.text]));

  const removeButton = (kind: Kind, id: string, text: string) => <button className={styles.remove} disabled={!!busy} onClick={() => ask(kind, id, text)}>
    <Icon name="remove" />{busy === id ? 'Removing…' : 'Remove'}</button>;
  const comment = (row: Row) => <article key={row.id} className={styles.comment}>
    <Pfp seed={`${row.dream}:${row.id}`} />
    <div><p className={styles.who}>Anonymous <When at={row.at} /></p><Text>{row.text}</Text></div>
    {removeButton('comments', row.id, row.text)}
  </article>;

  return <main className={styles.page}>
    <div className={styles.top}>
      <h1>Somnia <span>admin</span></h1>
      <div className={styles.tabs} role="group" aria-label="Show" style={{'--tab': tabs.findIndex(([key]) => key === tab)} as CSSProperties}>
        {tabs.map(([key, name]) => <button key={key} aria-pressed={tab === key} onClick={() => { setTab(key); scrollTo(0, 0); }}>{name}</button>)}
        <span className={styles.star} aria-hidden><svg width="18" height="18" viewBox="0 0 24 24"><path fill="#fff" d="M12 0Q12.8 11.2 24 12Q12.8 12.8 12 24Q11.2 12.8 0 12Q11.2 11.2 12 0Z"/></svg></span>
      </div>
      <div className={styles.links}>
        <a href="/vault">View site</a>
        <button onClick={async () => { await call('sign-out').catch(() => {}); location.reload(); }}>Sign out</button>
      </div>
    </div>

    <div className={styles.body}>
      <div className={styles.heading}>
        <div>
          <h2>{data ? `${total} ${nouns[tab][total === 1 ? 0 : 1]}` : ' '}</h2>
          {fresh > 0 && <p>{fresh} new this week</p>}
        </div>
        <div className={styles.tools}>
          {tab === 'dreams' && <select aria-label="Sort" value={sort} onChange={event => setSort(event.target.value as keyof typeof sorts)}>
            {Object.entries(sorts).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>}
          <input type="search" aria-label="Search" placeholder={`Search ${tab}`} value={search} onChange={event => setSearch(event.target.value)} />
        </div>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}

      {!rows ? !error && <div className={styles.loading} role="status" aria-label="Loading"><i/><i/><i/></div>
        : !rows.length ? <p className={styles.empty}>{wanted ? 'No matches.' : tab === 'removed' ? 'Nothing removed.' : `No ${tab} yet.`}</p>
        : <ul className={styles.list}>{rows.map(row => {
          if (tab === 'comments') return <li key={row.id}>
            <p className={styles.quote}>On: {dreamText.get(row.dream!) ?? 'a removed dream'}</p>{comment(row)}</li>;
          const kind = row.kind ?? 'dreams', id = row.kind ? row.id.slice(kind.length + 1) : row.id;
          const replies = tab === 'dreams' ? data!.comments.filter(reply => reply.dream === id) : [];
          return <li key={row.id}>
            <div className={styles.author}>
              <Pfp seed={id} />
              <p className={styles.who}>{tab === 'removed' ? kind === 'dreams' ? 'Dream' : 'Comment' : 'Anonymous'} <When at={row.at} /></p>
              {tab === 'removed'
                ? <button className={styles.restore} disabled={!!busy} onClick={() => restore(kind, id)}><Icon name="restore" />{busy === id ? 'Restoring…' : 'Restore'}</button>
                : removeButton('dreams', id, row.text)}
            </div>
            <Text>{row.text}</Text>
            {tab === 'dreams' && <div className={styles.numbers}>
              <span aria-label={`Score ${row.score}`}><Icon name="vote" />{row.score}</span>
              {replies.length > 0
                ? <button aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}><Icon name="comment" />{replies.length} {replies.length === 1 ? 'comment' : 'comments'}</button>
                : <span aria-label="No comments"><Icon name="comment" />0</span>}
            </div>}
            {open === id && replies.length > 0 && <div className={styles.replies}>{replies.map(comment)}</div>}
          </li>;
        })}</ul>}
    </div>
    <dialog ref={confirm} className={styles.confirm} aria-labelledby="confirm-title" onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close(); // A click outside the box cancels.
    }}>
      <div>
        <h2 id="confirm-title">Remove this {asking?.kind === 'comments' ? 'comment' : 'dream'}?</h2>
        <blockquote>{asking?.text}</blockquote>
        <p>It moves to Removed. You can bring it back any time.</p>
        <div>
          <button autoFocus onClick={() => confirm.current?.close()}>Cancel</button>
          <button className={styles.danger} onClick={() => { confirm.current?.close(); if (asking) remove(asking.kind, asking.id); }}>Yes, remove</button>
        </div>
      </div>
    </dialog>
    <div role="status">{undo && <div className={styles.toast}>{undo.kind === 'dreams' ? 'Dream' : 'Comment'} removed
      <button disabled={!!busy} onClick={() => restore(undo.kind, undo.id)}>Undo</button></div>}</div>
  </main>;
}
