# GrowMeOnline technology stack

**Updated:** 26 November 2026

This document records the checked-in runtime foundation. Update it when dependency, hosting, database or provider decisions change.

## Application

- Next.js 16.4.6, App Router and Cache Components
- React 19.3.1
- TypeScript 7.0.2
- Tailwind CSS 4.3.5
- Base UI through shadcn components
- Node.js 26 or newer; Bun 1.4.4

## Data and authentication

- PostgreSQL
- Prisma 7.10.1 with `@prisma/adapter-pg`
- Better Auth 1.7.26
- Better Auth email/password and Google providers
- Better Auth admin plugin
- Prisma client output: `src/generated/prisma/client`

## Email and configuration

- Mailjet for verification, password-reset, and contact-form email
- `MAILJET_SENDER_EMAIL` must be verified in the Mailjet account.
- Mailjet API errors are surfaced in server logs; signup users can request a verification resend from the post-registration screen.
- Environment values are loaded from `.env.local` and `.env`
- Public site origin: `NEXT_PUBLIC_BASE_URL` or `BETTER_AUTH_URL`
- Railway healthcheck and migration startup are configured in `railway.toml`
- Future Coolify scaling preparation is documented in
  [HOSTING-LOAD-BALANCING-PLAN.md](./HOSTING-LOAD-BALANCING-PLAN.md).
  `npm run start:web` starts the web process without migrations;
  `npm start` retains the existing migration-on-start behavior.
- An opt-in local Redis cache lab exists for synthetic multi-instance
  testing only; the app is not approved for multi-instance production.

## AI chat (disabled by default)

- The public chat uses the Vercel AI SDK and OpenAI `gpt-4o-mini`. It is available only when `GMO_CHAT_ENABLED=true`, the existing `GMO_PILOT_INTAKE_ENABLED=true` gate is open, and the provider and maintenance settings below are configured.
- The server requires `OPENAI_API_KEY`, `CHROMA_URL`, and `GMO_CHAT_MAINTENANCE_ENABLED=true`. PostgreSQL and `BETTER_AUTH_SECRET` are also required. n8n is not required. Never commit secrets.
- Chroma stores the curated public company facts in `src/features/chat/knowledge.ts`, not leads. `npm run chat:knowledge:seed` embeds and indexes them using OpenAI; rerun it after reviewing and changing the facts. Messages are embedded for retrieval and sent to OpenAI. The app does not save full transcripts. AI answers can still be incorrect.
- Chat leads live in PostgreSQL. Visitors may request follow-up through the form, which records contact consent; admins can see the leads at `/admin/chat-leads`. Unverified chat details do not authorize supplier dispatch or sharing.
- Schedule `npm run chat:maintenance` at least every five minutes against the same PostgreSQL database, with `tsx` and the generated Prisma client available. It deletes leads after five days of inactivity on the next successful run. Monitor failures. The flag does not start or verify the scheduler.
- Local Windows setup: `python -m venv .venv-chroma`, then `.venv-chroma\Scripts\python.exe -m pip install -r dev\chroma-requirements.txt`. Run `.venv-chroma\Scripts\chroma.exe run --path .chroma --host 127.0.0.1 --port 8000`; set `CHROMA_URL=http://127.0.0.1:8000` and the other chat settings in an ignored local environment file, then run `npm run chat:knowledge:seed`. Do not expose this unauthenticated local server to the network.
- Vercel cannot reach the local Chroma server. An authenticated HTTPS service reachable from Vercel, a tested scheduler, and a separately seeded knowledge collection are required for an online deployment. `CHROMA_AUTH_TOKEN` supplies a bearer token for a compatible HTTPS gateway; Chroma Cloud has not been configured or verified. Apply the new database migration only to an approved target after reviewing backups. `GMO_PILOT_INTAKE_ENABLED=true` also opens the enquiry intake gate.
- Synthetic integration tests require `CHAT_TEST_DATABASE_URL` and `DATABASE_URL` to match a disposable local PostgreSQL `chat_test_*` schema. Browser tests also require `CHAT_TEST_CHROMA_URL` to point to a local Chroma server; they create and remove an isolated collection. After applying migrations and building, run `npx tsx --test tests/integration/chat-leads.test.ts` and `npx playwright test --config playwright.chat.config.ts`. Set `CHAT_TEST_CLOSED=true` and repeat for the closed-pilot gate. Browser tests use a mock model.

## Media storage

- Bunny Storage has been selected for development/testing supplier media.
- Supplier media uses Bunny's regional HTTP Storage API from server-only code; the storage password is never sent to the browser. S3 compatibility and a Pull Zone are not required for this server-proxied delivery path.
- Local Bunny configuration is stored in the ignored `.env`; never copy its secret values into source control or documentation.
- Browser compression and server-side Sharp decoding/re-encoding produce bounded WebP images. Uploads require an email-verified supplier owner, are private while pending, and require admin approval before public delivery.
- Public images are served through an authorization-aware application route. Pending media is available only to its owner and admins; verification documents are excluded from this flow.
- `BUNNY_MEDIA_UPLOADS_ENABLED` must be explicitly set to `true`; it is disabled by default in environments without that setting. Keep production uploads disabled until privacy, media rights, retention, and deletion policies are approved.
- A Bunny Pull Zone/CDN can be considered later to reduce application bandwidth. Orphan reconciliation and a documented retention/deletion policy remain open.

## Quality commands

- `npm test`: sixteen focused unit tests
- `npm run lint`: Oxlint
- `npm exec tsc -- --noEmit`: TypeScript type-check
- `npm run build`: Prisma generation plus the Next.js production build
- `npm run db:pilot-readiness`: controlled-pilot supplier coverage report

## Environment boundary

Development and tests must use an explicitly approved database. The configured hosted Neon database is for testing only; do not run destructive migrations or reset commands against live or real-customer data. New migrations must be reviewed and deployed only to an approved target.
