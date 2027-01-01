# Somnia web

Run `pnpm install` then `pnpm dev` in this directory. For a production preview use
`pnpm build && pnpm start -H 127.0.0.1`. Set NEXT_PUBLIC_FIREBASE_CONFIG in
.env.local to the Firebase web app configuration as a single JSON object before building.
The local preview connects to the configured project, including writes.

The vault loads 20 documents per live query in Firestore document ID order.
Scrolling near the end subscribes to the next page. Tabs stay mounted so drafts,
scroll position and loaded pages survive switching. Duplicate text is hidden after
normalizing Unicode, case and whitespace. No records are deleted.

On entry the browser prefetches a text-only first page from /api/vault. The
server shares that public preview across visits and revalidates it after 30s.
The browser may reuse it for 15s. Opening the vault starts the live query,
which supersedes the preview. A cold cache still needs a Firestore round trip.

## Local votes and comments

Use Node 22.13+ with node:sqlite. The server creates .data/social.sqlite in
the Next.js working directory. Votes and comments use Firestore dream IDs.
One vote per browser cookie per dream, with click-again removal. Clearing
cookies resets that identity. Comments are public to users of this server.
No Firebase rules were changed. Use persistent storage and add moderation
and abuse controls before a public deployment. Ephemeral hosts will lose local data.
