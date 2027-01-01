# Somnia web

Run `pnpm install` then `pnpm dev` in this directory. For a production preview use
`pnpm build && pnpm start -H 127.0.0.1`. Set NEXT_PUBLIC_FIREBASE_CONFIG in
.env.local to the Firebase web app configuration as a single JSON object before building.
The local preview connects to the configured project, including writes.

The vault loads 20 documents per live query newest first.
Scrolling near the end subscribes to the next page. Tabs stay mounted so drafts,
scroll position and loaded pages survive switching. Duplicate text is hidden after
normalizing Unicode, case and whitespace. No records are deleted.

On entry the browser prefetches the first page with its votes from /api/vault. The
server shares that public preview across visits and revalidates it after 30s.
The browser may reuse it for 15s. Opening the vault starts the live query,
which supersedes the preview. A cold cache still needs a Firestore round trip.

Each tab has its own address (/ and /vault), so reloading keeps your place.

## Votes, comments and the admin page

The server stores these in Firestore with a service account. Browsers cannot reach
them: ../firestore.rules only lets the public read dreams and add one. Deploy rules and
indexes from the folder above with `firebase deploy --only firestore`.

Server settings (never commit them):
- FIREBASE_SERVICE_ACCOUNT: the service account JSON on one line.
- ADMIN_ORIGIN: the site address. Defaults to https://somnia.anants.studio.
- ADMIN_SETUP_HASH: SHA-256 hex of a random setup code, needed only to create the passkey.

/admin opens with one owner passkey. Create it once at /admin#setup=CODE. Lost it? Delete
the document in adminPasskeys, set a new ADMIN_SETUP_HASH and repeat. Removing a dream or
comment moves it to the removed collection, and it can be restored.

To run locally without touching live votes, start the Firestore emulator and set
FIRESTORE_EMULATOR_HOST.
