'use client';

import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { db } from './firebase';
import styles from './Write.module.css';

const dreamHint = 'Write about your dreams here....';

type Notice = {
  kind: 'success' | 'error';
  message: string;
};

export default function Write() {
  const [dream, setDream] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const posting = useRef(false);
  const successSound = useRef<HTMLAudioElement>(null);

  // Keep an unfinished dream through a reload, in this tab only.
  const restored = useRef(false);
  useEffect(() => {
    try {
      if (restored.current) sessionStorage.setItem('dream', dream);
      else setDream((current) => current || sessionStorage.getItem('dream') || '');
    } catch {} // Storage can be blocked; the page works without it.
    restored.current = true;
  }, [dream]);

  useEffect(() => {
    if (notice?.kind !== 'success') return;

    const timeout = window.setTimeout(() => setNotice(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function postDream(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (posting.current || !dream.trim()) return;

    posting.current = true;
    setIsPosting(true);
    setNotice(null);
    try {
      await addDoc(collection(db, 'dreams'), {
        text: dream,
        status: 'approved',
        timestamp: serverTimestamp(),
      });

      setDream((current) => (current === dream ? '' : current));
      setNotice({ kind: 'success', message: 'Dream added successfully!' });
    } catch {
      setNotice({ kind: 'error', message: 'Could not add dream. Try again.' });
      return;
    } finally {
      posting.current = false;
      setIsPosting(false);
    }

    const sound = successSound.current;
    if (sound) {
      sound.currentTime = 0;
      void sound.play().catch(() => {});
    }
  }

  return (
    <section className={styles.stage}>
      <div className={styles.content}>
        <h1 className={styles.heading}>Somnia. Share your wildest dreams.</h1>

        <form className={styles.form} onSubmit={postDream}>
          <div className={styles.field}>
            <svg className={styles.moon} viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M11 2a10 10 0 1 0 11 11 8 8 0 0 1-11-11Zm-2.6 3.1a10 10 0 0 0 10.5 10.5A8 8 0 1 1 8.4 5.1Z"
              />
            </svg>

            <div className={styles.inputArea}>
              <div className={styles.sizer} aria-hidden="true">
                {dream || dreamHint}{'\u200b'}
              </div>
              <textarea
                className={styles.textarea}
                aria-label="Dream"
                placeholder={dreamHint}
                rows={1}
                value={dream}
                onChange={(event) => setDream(event.target.value)}
              />
            </div>
          </div>

          <button className={styles.post} type="submit" disabled={isPosting}>
            Post
            <svg className={styles.send} viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M17.27 6.73 13.02 16.9l-1.15-3.84-.31-1.03-1.03-.31-3.84-1.15 10.58-3.84M20 4 4 10l.01.99L11 13l2 6.99 1 .01L20 4Z"
              />
            </svg>
          </button>
        </form>
      </div>

      <div className={styles.notices} role="status">
        {notice && (
          <div className={styles.notice} data-kind={notice.kind}>
            {notice.message}
          </div>
        )}
      </div>
      <audio ref={successSound} src="/assets/audio/sound_effect.ogg" preload="auto" hidden />
    </section>
  );
}
