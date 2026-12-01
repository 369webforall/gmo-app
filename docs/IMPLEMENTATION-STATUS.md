# GrowMeOnline implementation status

**Updated:** 1 December 2026
**Target:** v2.6 connected supplier/client account and business-profile scope  
**Status vocabulary:** `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `IN_REVIEW`, `DONE`

This is a repository snapshot, not a claim of production readiness. See [`IMPLEMENTATION-PLAN.md`](./IMPLEMENTATION-PLAN.md) for the ordered work and acceptance criteria.

## Workstream status

| Workstream                     | Status      | Current evidence / remaining work                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Foundation and audit        | IN_PROGRESS | Phase 0 audit and platform ADR exist; `docs/TECH-STACK.md` now records the checked-in stack and environment boundary. Complete migration/test baseline work remains.                                                                                                                                                                             |
| B. Identity and authentication | IN_PROGRESS | Better Auth supports signup, sign-in/out, email verification and password reset. Signup and verification callbacks now continue to the client profile; account security tests and complete rate-limit coverage remain.                                                                                                                           |
| C. Supplier registration       | IN_PROGRESS | Added verified-user owner-scoped drafts, submission, review feedback, and resubmission. Owner edits and submissions use guarded status transitions and audit events. Admin email/password login and dashboard smoke passed. Expanded authenticated profile/media acceptance is implemented, including cross-owner media deletion denial, but the latest run was blocked at owner sign-in by rejected credentials; no profile changes were made. |
| D. Client registration/account | IN_PROGRESS | Homepage now links directly to client signup. After email verification, `/dashboard/client` creates the one-to-one `Client` profile idempotently; profile updates, account-scoped enquiry pages, verified-email guest linking and visible privacy-action feedback are implemented. Retention execution remains an approved operational workflow. |
| E. Supplier business page      | IN_PROGRESS | Public `/b/[slug]` pages include offerings, JSON-LD, and admin-approved media; approved/verified/indexable filtering, sitemap eligibility, and slug history redirects are implemented. Contact name, phone, email, and website now require separate supplier opt-ins and default private; public responses are sanitized before rendering. Full approved-profile browser acceptance remains gated on authenticated synthetic accounts. |
| F. Supplier profile data/media | IN_PROGRESS | Added browser/server WebP compression, authenticated owner uploads to Bunny HTTP Storage, private pending delivery, owner removal, and an admin approval gate. Unit tests cover private access and failed-upload recovery; browser acceptance now covers owner/admin previews, public visibility, upload/removal, moderation, metadata/sitemap behavior, audit records, and cross-owner deletion denial. The authenticated browser journey is not yet executed; live failure cleanup, orphan reconciliation, and approved retention/deletion policy remain. |
| G. Admin supplier operations   | IN_PROGRESS | Supplier register, review, audit, separate public indexability, private preview and category/location management exist. Admins can preview, approve, remove and audit public supplier images.                                                                                                                                                                |
| H. SEO and discovery           | IN_PROGRESS | Public supplier metadata, sitemap, robots, structured data and indexable public filtering exist. Slug history redirects preserve old URLs; category/location doorway and image SEO remain.                                                                                                                                                       |
| I. Account-linked enquiries    | IN_PROGRESS | Guest guided and supplier-targeted enquiries share a canonical model/service. Signed-in enquiries associate with a verified user's `Client`; verified account email automatically claims matching guest enquiries with no phone-only linking.                                                                                                    |
| J. Subscription/entitlement    | BLOCKED     | Five-assignment quota ledger exists. Paid subscription/payment models and checkout are absent; provider and billing terms require owner approval. Do not activate payments.                                                                                                                                                                      |
| K. Blog and homepage content   | DONE        | Four published articles are seeded into the blog schema and served through local archive, category, detail, metadata, structured-data, and sitemap routes. Homepage feature and latest-article sections are integrated. No admin authoring CMS is included. |
| Quality and release gates      | IN_PROGRESS | 22 unit tests, 3 rolled-back database integration tests, lint, TypeScript, build, all 9 public browser checks, and admin login/dashboard smoke pass. Playwright discovers 11 tests, including the expanded profile/media journey; the latest targeted run failed at owner sign-in before making profile changes. All 24 Prisma migrations are applied; the controlled supplier-gate test passes with rollback verified. |

## Current safeguards and constraints

- Public enquiry intake is closed by default and also requires five eligible suppliers per category/city.
- The 1 December 2026 coverage report found `1/6` combinations ready: Plumbing/Pretoria has six eligible suppliers. Simulation suppliers are excluded; refresh with `npm run db:pilot-readiness` before any launch decision.
- Supplier-specific requests are restricted to the selected supplier unless customer approval for an alternative is obtained.
- Dispatch writes quota, audit, and outbox records transactionally; outbox events do not send provider messages.
- Public visibility requires an approved, verified, active, non-deleted supplier.
- Supplier contact fields are private by default. Each field is returned publicly only after an explicit supplier opt-in; pending review allows revoking, not adding, public fields.
- Development remains local. The authorized Neon database is for testing only, not live customer/supplier records; production deployment and destructive resets require separate approval.
- Do not enable live intake, payment collection, uploads, or automated messaging until the relevant owner decisions and launch gates are complete.
- Local student testing: `.env.local` enables the public enquiry intake flag and `.env` enables the Bunny media upload path. Public server-side coverage and verified-owner/server authorization gates remain active; production deployment and live message automation remain disabled.

## Verification evidence

| Check                             | Latest recorded result                                                                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                        | Pass: 22 unit tests, including supplier resubmission/edit eligibility, per-field public contact filtering, private media access, and failed-upload recovery.                                       |
| `npm run lint`                    | Pass.                                                                                                                                                                                           |
| `npm run build`                   | Pass; Prisma client generated and Next.js 16 generated all 37 routes.                                                                                                                          |
| Reconciliation command guard      | Pass: `npm run db:reconcile-media` refuses to run unless both reconciliation and Bunny upload flags are explicitly enabled; no objects or records are modified by the guard check. |
| Prisma migration status           | Pass on retry: all 24 migrations are applied to the configured Neon test database.                                                                                                                                                                              |
| PostgreSQL integration tests      | Pass: client/enquiry isolation, cross-owner supplier isolation, and private-by-default contact persistence verified in rolled-back transactions.                                                                                                               |
| Playwright smoke suite            | Pass: all 9 public browser checks and the admin email/password login/dashboard check. `npm run test:e2e -- --list` discovers 11 tests. The targeted expanded journey failed at owner sign-in (`npm run test:e2e -- --grep "supplier owner and admin complete profile and media acceptance"`); local E2E keys are absent from `.env.local`, so the test loaded the existing `.env` values. No supplier data was changed. Google OAuth remains unverified. |
| Blog content and homepage delivery | Pass: four seeded articles; local archive, category filtering, article rendering, metadata, sitemap, and homepage links verified by targeted Playwright tests. |
| Supplier onboarding validation    | Status guards, draft audit events, changes-request feedback, contact preferences, TypeScript, and Oxlint pass. The expanded owner/admin browser journey includes profile visibility, owner/admin private previews, upload/removal, moderation, public delivery, metadata/sitemap, audit checks, and cross-owner media isolation; execution remains pending valid synthetic owner credentials. |
| `npm run db:pilot-supply-test`    | Pass: five-supplier gate verified in a transaction; rollback confirmed and no test supplier rows persisted.                                                                                       |
| `npm run db:pilot-simulate`       | Pass: 3 simulated suppliers, availability responses, dispatches, quota entries, history transitions, and outbox events verified. Simulation rows persist and are marked; no messages were sent. |
| `npm run db:pilot-readiness`      | 1 December refresh: `1/6` combinations ready. Plumbing/Pretoria has 6; Plumbing/Johannesburg and Handyman/Johannesburg each have 0; Electrical/Johannesburg, Electrical/Pretoria, and Handyman/Pretoria each have 1. |
| Client registration flow          | Signup and verification callbacks target `/dashboard/client`; profile and deletion actions return visible status. Actual email delivery still depends on valid Resend sender configuration.     |
| Database integration / Playwright | Three database tests pass in rolled-back transactions. Admin login reaches the dashboard. Owner login fails with an invalid-password response before the lifecycle test changes any profile data. Put the rotated/correct synthetic credentials in ignored `.env.local` and rerun; do not share them in chat. |

## Remaining acceptance gates — 1 December 2026

### Before authenticated browser testing

- Use only verified synthetic supplier-owner and admin accounts in ignored `.env.local`. The admin email/password smoke test passes. The configured owner password is rejected; verify the password or account locally before retrying. Never put credentials in chat or source.
- Put the rotated/correct synthetic owner credentials in ignored `.env.local`, then run the implemented browser suite for save/submit, review feedback/resubmission, approval/indexability, media preview/upload/removal/moderation, and cross-owner isolation.

### Work in this order

1. **Authenticated supplier lifecycle:** run the owner/admin browser journey with the verified synthetic accounts and record the result.
2. **Media lifecycle:** execute the existing owner/admin pending-preview, approval/removal, owner-removal, and failed-upload recovery coverage end to end; keep production uploads disabled.
3. **Public page acceptance:** check canonical metadata, sitemap eligibility, private preview behavior, and opted-in contact fields on an approved synthetic supplier.
4. **Readiness:** refresh category/city coverage before any pilot decision; keep intake closed until every combination meets the five-supplier gate.
5. **Launch gates:** complete privacy/legal review, backup/restore, monitoring, retention/deletion operations, and production checks.

### Still blocked or later

- Production supplier photo uploads remain disabled by default. Local development uses Bunny's authenticated HTTP Storage API and app-proxied delivery; production activation still depends on privacy, media-rights, retention, and deletion approval. A Pull Zone is optional for future CDN optimization.
- Public enquiry intake remains closed; the 1 December readiness report has `1/6` service-area combinations ready. Re-run the readiness command before any pilot decision.
- Blog publishing is currently seed-managed; there is no admin create/edit/preview workflow. Add a CMS only after its authoring, review, and publishing requirements are agreed.
- Keep billing disabled. Finish privacy/legal review, deletion-retention operations, backup/restore, monitoring, and production checks before launch.
- Expand account security and cross-account authorization tests; do not execute deletion requests without the approved identity and retention workflow.
