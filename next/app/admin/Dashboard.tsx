'use client';

import {useEffect, useState} from 'react';
import {call} from './call';
import styles from './admin.module.css';

type Kind = 'dreams' | 'comments';
type Row = {id: string; text: string; at: number | null; score?: number; count?: number; dream?: string; kind?: Kind};
type Data = {dreams: Row[]; comments: Row[]; removed: Row[]};
const tabs = {dreams: 'Dreams', comments: 'Comments', removed: 'Removed'} as const;
const date = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'});
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Dashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<keyof Data>('dreams');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function run(key: string, work: () => Promise<unknown>) {
    setBusy(key);
    setError('');
    try { await work(); setData(await call('list')); }
    catch (cause) {
      if ((cause as {status?: number}).status === 401) return location.reload();
      setError('That didn’t work. Try again.');
    }
    setBusy('');
  }
  useEffect(() => { run('load', async () => {}); }, []);

  const dreamText = new Map(data?.dreams.map(dream => [dream.id, dream.text]));
  const rows = data?.[tab].filter(row => row.text.toLowerCase().includes(search.trim().toLowerCase()));

  return <main className={styles.page}>
    <header className={styles.top}>
      <h1>Somnia admin</h1>
      <a href="/">View site</a>
      <button onClick={async () => { await call('sign-out').catch(() => {}); location.reload(); }}>Sign out</button>
    </header>
    <div className={styles.bar}>
      <div role="group" aria-label="Show" className={styles.tabs}>
        {(Object.keys(tabs) as (keyof Data)[]).map(key =>
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{tabs[key]} <span>{data?.[key].length ?? ''}</span></button>)}
      </div>
      <input type="search" aria-label="Search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)} />
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {!rows ? !error && <p className={styles.empty}>Loading…</p> : !rows.length
      ? <p className={styles.empty}>{search.trim() ? 'No matches.' : tab === 'removed' ? 'Nothing removed.' : `No ${tab} yet.`}</p>
      : <ul className={styles.list}>{rows.map(row => {
        const kind = row.kind ?? tab as Kind, id = row.kind ? row.id.slice(kind.length + 1) : row.id, restoring = tab === 'removed';
        return <li key={row.id}>
          <div>
            <p className={styles.text}>{row.text}</p>
            <p className={styles.meta}>
              {restoring && `${kind === 'dreams' ? 'Dream' : 'Comment'} removed `}
              {row.at && date.format(row.at)}
              {tab === 'dreams' && ` · ${row.score} score · ${plural(row.count ?? 0, 'comment')}`}
              {row.dream && ` · on “${(dreamText.get(row.dream) ?? 'a removed dream').slice(0, 60)}”`}
            </p>
          </div>
          <button disabled={!!busy} onClick={() => run(row.id, () => call(restoring ? 'restore' : 'remove', {kind, id}))}>
            {busy === row.id ? '…' : restoring ? 'Restore' : 'Remove'}</button>
        </li>;
      })}</ul>}
  </main>;
}
