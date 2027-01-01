'use client';

import { useEffect, useRef, useState } from 'react';
import { faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';
import Read from './Read';
import Write from './Write';

const links = [
  ['Anant Singhal', 'https://www.linkedin.com/in/anant-singhal-linkdn/', faLinkedin],
  ['GithubAnant', 'https://github.com/GithubAnant', faGithub],
] as const;

export default function Home() {
  const [reading, setReading] = useState(false);
  const [visited, setVisited] = useState(false);
  const [preview, setPreview] = useState<{id: string; text: string}[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/vault', {signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(setPreview)
      .catch(() => {}); // Live Firestore still loads if the preview is unavailable.
    return () => controller.abort();
  }, []);
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <>
      <header className={reading ? 'vault' : ''}>
        <button className="menu" aria-label="Open menu" onClick={() => drawer.current?.showModal()}>
          <svg width="24" height="24" aria-hidden><path stroke="currentColor" strokeWidth="2" d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
        <nav aria-label="Somnia" data-reading={reading}>
          <button aria-pressed={!reading} onClick={() => setReading(false)}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="m15 5 4 4M4 20l5-1L21 7a2.83 2.83 0 0 0-4-4L5 15z"/></svg>
            Write a dream</button>
          <button aria-pressed={reading} onClick={() => { setVisited(true); setReading(true); }}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M20 14A9 9 0 0 1 10 4a8.5 8.5 0 1 0 10 10ZM17 2v6m-3-3h6"/></svg>
            Dream Vault</button>
        </nav>
      </header>
      <main>
        <div hidden={reading}><Write /></div>
        <div hidden={!reading}>{visited && <Read preview={preview} onWrite={() => setReading(false)} />}</div>
      </main>
      <dialog aria-label="Social links" ref={drawer} onClick={e => {
        if (e.clientX > e.currentTarget.getBoundingClientRect().right) e.currentTarget.close();
      }}>
        {links.map(([name, url, {icon: [width, height,,, path]}]) => (
          <a key={name} href={url} target="_blank" rel="noopener noreferrer">
            <svg width="24" height="24" viewBox={`0 0 ${width} ${height}`} aria-hidden>
              <path fill="currentColor" d={String(path)}/>
            </svg>{name}
          </a>
        ))}
      </dialog>
    </>
  );
}
