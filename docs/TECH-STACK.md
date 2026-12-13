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
- The server requires `OPENAI_API_KEY`, `GMO_CHAT_MAINTENANCE_ENABLED=true`, an HTTPS `CHAT_N8N_WEBHOOK_URL`, and `CHAT_N8N_WEBHOOK_SECRET`. Store these in the deployment's secret configuration, not in source control. The webhook receives only an event ID and chat lead ID, authenticated with a bearer token; n8n must deduplicate by the `Idempotency-Key` header.
- Schedule `npm run chat:maintenance` at least every five minutes in the same environment and database as the app, with `tsx` and the generated Prisma client available. It deletes leads after 72 hours of chat inactivity and delivers pending n8n notifications with retry. Deletion occurs on the next successful job run, not exactly at the 72-hour mark. Monitor and alert on job failures and backlog; the application cannot verify that an external scheduler is actually running.
- Chat leads are separate from service enquiries and do not authorize matching, dispatch or sharing with suppliers. They are visible to admins under Chat leads, and model-generated details are unverified. No full transcript is persisted by the application; messages are sent to OpenAI.
- Before enabling chat, review the privacy notice and OpenAI/n8n processing terms, configure and test the scheduler and n8n endpoint, and obtain the existing pilot and deployment approvals. Do not send real customer data to the test database.
- Synthetic chat integration tests require `CHAT_TEST_DATABASE_URL` and `DATABASE_URL` to match a disposable local PostgreSQL schema named `chat_test_*`. After applying migrations to that isolated schema and running the build, run `npx tsx --test tests/integration/chat-leads.test.ts` and `npx playwright test --config playwright.chat.config.ts`. Set `CHAT_TEST_CLOSED=true` and repeat the Playwright command to test the closed-pilot gate. The browser test uses a local mock model; it does not assess real OpenAI response quality.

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
