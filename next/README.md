# Somnia web

Run `pnpm install` then `pnpm dev` in this directory. For a production preview use
`pnpm build && pnpm start -H 127.0.0.1`. Set NEXT_PUBLIC_FIREBASE_CONFIG in
.env.local to the Firebase web app configuration as a single JSON object before building.
The local preview connects to the configured project, including writes.

The vault loads 20 documents per live query in Firestore document ID order.
Scrolling near the end subscribes to the next page. Tabs stay mounted so drafts,
scroll position and loaded pages survive switching. Duplicate text is hidden after
normalizing Unicode, case and whitespace. No records are deleted.
