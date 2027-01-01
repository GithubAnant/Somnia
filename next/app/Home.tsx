'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';
import Read from './Read';
import Write from './Write';

const links = [
  ['LinkedIn', 'Anant Singhal', 'https://www.linkedin.com/in/anant-singhal-linkdn/', faLinkedin],
  ['GitHub', 'GithubAnant', 'https://github.com/GithubAnant', faGithub],
] as const;

export default function Home() {
  // The address holds the tab, so reloading or going back keeps your place.
  const reading = usePathname() === '/vault';
  const [visited, setVisited] = useState(reading);
  if (reading && !visited) setVisited(true);
  const open = (path: string) => { if (location.pathname !== path) history.pushState(null, '', path); };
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
      <header>
        <button className="menu" aria-label="Open menu" onClick={() => drawer.current?.showModal()}>
          <svg width="24" height="24" aria-hidden><path stroke="currentColor" strokeWidth="2" d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
        <nav aria-label="Somnia">
          <button aria-pressed={!reading} onClick={() => open('/')}>
            Share a dream</button>
          <button aria-pressed={reading} onClick={() => open('/vault')}>
            Dream Vault</button>
          <span className="star" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#fff" d="M12 0Q12.8 11.2 24 12Q12.8 12.8 12 24Q11.2 12.8 0 12Q11.2 11.2 12 0Z"/></svg>
          </span>
        </nav>
      </header>
      <main>
        <div hidden={reading}><Write /></div>
        <div hidden={!reading}>{visited && <Read preview={preview} onWrite={() => open('/')} />}</div>
      </main>
      <dialog aria-label="Menu" ref={drawer} onClick={e => {
        if (e.clientX > e.currentTarget.getBoundingClientRect().right) e.currentTarget.close();
      }}>
        <button className="close" aria-label="Close menu" onClick={() => drawer.current?.close()}>
          <svg width="24" height="24" aria-hidden><path stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
        <p className="brand">Somnia</p>
        <p className="tagline">Share your wildest dreams.</p>
        <p className="madeBy">Made by Anant</p>
        {links.map(([site, name, url, {icon: [width, height,,, path]}]) => (
          <a key={site} href={url} target="_blank" rel="noopener noreferrer">
            <svg width="22" height="22" viewBox={`0 0 ${width} ${height}`} aria-hidden>
              <path fill="currentColor" d={String(path)}/>
            </svg>
            <span><strong>{site}</strong>{name}</span>
            <svg className="out" width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
          </a>
        ))}
      </dialog>
    </>
  );
}
