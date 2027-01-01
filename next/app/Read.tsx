"use client";

import { collection, documentId, limit, onSnapshot, orderBy, query, startAfter, type QueryDocumentSnapshot } from "firebase/firestore";
import { useEffect, useState, useRef, useMemo } from "react";
import { db } from "./firebase";
import Social, {useStats} from "./Social";
import styles from "./Read.module.css";

type Dream = {
  id: string;
  text: string;
};

export default function Read({ onWrite, preview }: { onWrite: () => void; preview: Dream[] | null }) {
  const [failed, setFailed] = useState(false);
  const [pages, setPages] = useState<QueryDocumentSnapshot[][]>([]);
  const [requested, setRequested] = useState(1);
  const sentinel = useRef<HTMLLIElement>(null);
  const pageSize = 20;

  // Each live page starts after the last raw document, even when duplicates are hidden.
  const subscriptions = useRef<{cursor?: string; stop: () => void}[]>([]);
  useEffect(() => () => {
    subscriptions.current.splice(0).forEach(sub => sub.stop());
  }, []);

  useEffect(() => {
    const subs = subscriptions.current;
    for (let i = 0; i < requested; i++) {
      const previous = pages[i - 1];
      if (i && previous?.length !== pageSize) break;
      const cursor = previous?.at(-1)?.id;
      if (subs[i] && subs[i].cursor === cursor) continue;
      subs.splice(i).forEach(sub => sub.stop());
      const q = query(collection(db, "dreams"), orderBy(documentId()),
        ...(cursor ? [startAfter(cursor)] : []), limit(pageSize));
      const stop = onSnapshot(q, snapshot => {
        setPages(current => {
          const next = current.slice();
          if (next[i]?.at(-1)?.id !== snapshot.docs.at(-1)?.id ||
              snapshot.size < pageSize) next.length = i;
          next[i] = snapshot.docs;
          return next;
        });
      }, () => setFailed(true));
      subs.push({cursor, stop});
      break;
    }
    subs.splice(pages.length + (pages.at(-1)?.length === pageSize || !pages.length ? 1 : 0))
      .forEach(sub => sub.stop());
  }, [pages, requested]);

  const more = pages.at(-1)?.length === pageSize;
  useEffect(() => {
    if (!sentinel.current || !more || pages.length < requested) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setRequested(pages.length + 1);
    }, {root: sentinel.current.parentElement, rootMargin: "400px"});
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [pages, more, requested]);

  const dreams = useMemo(() => {
    if (!pages.length && !preview) return null;
    const seen = new Set<string>();
    const unique: Dream[] = [];
    const rows = pages.length
      ? pages.flatMap(page => page.map(doc => ({id: doc.id, text: doc.get("text")})))
      : preview ?? [];
    for (const {id, text} of rows) {
        if (typeof text !== "string") continue;
        const key = text.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        unique.push({id, text});
    }
    return unique;
  }, [pages, preview]);

  const stats = useStats(dreams?.map(dream=>dream.id).join(",") ?? "");
  return (
    <section className={styles.read} aria-labelledby="dream-vault-heading">
      <h1 id="dream-vault-heading" className={styles.heading}>
        What Others Dreamed
      </h1>

      {failed ? <p role="alert" style={{textAlign:"center"}}>Could not load dreams. Please try again.</p> : dreams === null ? (
        <div className={styles.spinner} role="status" aria-label="Loading dreams" />
      ) : (
        <ul className={styles.dreams} aria-labelledby="dream-vault-heading">
          {dreams.map((dream) => (
            <li className={styles.card} key={dream.id}>
              <div className={styles.author}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
                <span>Anonymous</span>
              </div>
              <p className={styles.text}>{dream.text}</p>
              <Social id={dream.id} initial={stats[dream.id]} />
            </li>
          ))}
          {more && <li ref={sentinel} aria-hidden style={{height: 1}} />}
        </ul>
      )}

      <button
        type="button"
        className={styles.addDream}
        onClick={onWrite}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
        </svg>
        Add your own
      </button>
    </section>
  );
}
