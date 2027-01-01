import 'server-only';
import {createHash, randomBytes, timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';
import {generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse} from '@simplewebauthn/server';
import {database} from '../server';

// One owner passkey per site. No password exists, and sessions can be revoked because only their hash is stored.
const origin = process.env.ADMIN_ORIGIN ?? 'https://somnia.anants.studio';
const rpID = new URL(origin).hostname;
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const passkey = () => database().doc(`adminPasskeys/${rpID}`);
const SESSION = '__Host-somnia-admin', CHALLENGE = '__Host-somnia-challenge';
const hours = 12;

export const sameOrigin = (value: string | null) => value === origin;

async function setCookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, {httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge});
}

/** Store a single-use secret; only its hash is kept. */
async function issue(kind: 'adminSessions' | 'adminChallenges', cookie: string, seconds: number, data: object) {
  const token = randomBytes(32).toString('base64url');
  await database().doc(`${kind}/${hash(token)}`).set({...data, rpID, expires: Date.now() + seconds * 1000});
  await setCookie(cookie, token, seconds);
}

async function takeChallenge(purpose: string) {
  const token = (await cookies()).get(CHALLENGE)?.value;
  if (!token) return null;
  const ref = database().doc(`adminChallenges/${hash(token)}`);
  const data = await database().runTransaction(async tx => {
    const doc = await tx.get(ref);
    if (doc.exists) tx.delete(ref);
    return doc.data();
  });
  return data && data.purpose === purpose && data.rpID === rpID && data.expires > Date.now() ? data.challenge as string : null;
}

export async function signedIn() {
  const token = (await cookies()).get(SESSION)?.value;
  if (!token) return false;
  const data = (await database().doc(`adminSessions/${hash(token)}`).get()).data();
  return !!data && data.rpID === rpID && data.expires > Date.now();
}

export async function signOut() {
  const token = (await cookies()).get(SESSION)?.value;
  if (token) await database().doc(`adminSessions/${hash(token)}`).delete();
  await setCookie(SESSION, '', 0);
}

function setupCodeMatches(code: unknown) {
  const expected = process.env.ADMIN_SETUP_HASH;
  if (typeof code !== 'string' || !expected || !/^[0-9a-f]{64}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(hash(code), 'hex'), Buffer.from(expected, 'hex'));
}

export async function setupOptions(code: unknown) {
  if (!setupCodeMatches(code) || (await passkey().get()).exists) return null;
  const options = await generateRegistrationOptions({
    rpName: 'Somnia admin', rpID, userName: 'owner', attestationType: 'none',
    authenticatorSelection: {residentKey: 'required', userVerification: 'required'},
  });
  await issue('adminChallenges', CHALLENGE, 300, {challenge: options.challenge, purpose: 'setup'});
  return options;
}

export async function setup(code: unknown, response: any) {
  if (!setupCodeMatches(code)) return false;
  const expectedChallenge = await takeChallenge('setup');
  if (!expectedChallenge) return false;
  const {verified, registrationInfo} = await verifyRegistrationResponse({
    response, expectedChallenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
  });
  if (!verified || !registrationInfo) return false;
  const {id, publicKey, counter, transports} = registrationInfo.credential;
  // create() fails if a passkey is already saved, so the setup link works once.
  await passkey().create({id, publicKey: Buffer.from(publicKey).toString('base64url'), counter, transports: transports ?? []});
  await issue('adminSessions', SESSION, hours * 3600, {});
  return true;
}

export async function signInOptions() {
  const options = await generateAuthenticationOptions({rpID, userVerification: 'required'});
  await issue('adminChallenges', CHALLENGE, 300, {challenge: options.challenge, purpose: 'sign-in'});
  return options;
}

export async function signIn(response: any) {
  const expectedChallenge = await takeChallenge('sign-in');
  const saved = (await passkey().get()).data();
  if (!expectedChallenge || !saved || response?.id !== saved.id) return false;
  const {verified, authenticationInfo} = await verifyAuthenticationResponse({
    response, expectedChallenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
    credential: {id: saved.id, publicKey: new Uint8Array(Buffer.from(saved.publicKey, 'base64url')), counter: saved.counter, transports: saved.transports},
  });
  if (!verified) return false;
  await passkey().update({counter: authenticationInfo.newCounter});
  await issue('adminSessions', SESSION, hours * 3600, {});
  return true;
}
