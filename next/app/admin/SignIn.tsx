'use client';

import {startAuthentication, startRegistration} from '@simplewebauthn/browser';
import {useEffect, useState} from 'react';
import {call} from './call';
import styles from './admin.module.css';

export default function SignIn() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    // The setup code sits after the #, which browsers never send to a server or log.
    const match = location.hash.match(/^#setup=([\w-]+)$/);
    if (match) { setCode(match[1]); history.replaceState(null, '', location.pathname); }
  }, []);

  async function enter() {
    setBusy(true);
    setError('');
    try {
      if (code) await call('setup', {code, response: await startRegistration({optionsJSON: await call('setup-options', {code})})});
      else await call('sign-in', {response: await startAuthentication({optionsJSON: await call('sign-in-options')})});
      location.reload();
    } catch (cause) {
      setBusy(false);
      if ((cause as Error).name === 'NotAllowedError') return setError('Cancelled. Try again when you’re ready.');
      setError(code ? 'This setup link has already been used or isn’t valid.' : 'That passkey didn’t work here.');
    }
  }

  return <main className={styles.signIn}>
    <div>
      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden><path fill="#fff" d="M12 0Q12.8 11.2 24 12Q12.8 12.8 12 24Q11.2 12.8 0 12Q11.2 11.2 12 0Z"/></svg>
      <h1>Somnia admin</h1>
      <p>{code ? 'Create the one passkey that opens this page.' : 'Owner only.'}</p>
      <button className={styles.primary} disabled={busy} onClick={enter}>{busy ? 'Waiting…' : code ? 'Create passkey' : 'Sign in with passkey'}</button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  </main>;
}
