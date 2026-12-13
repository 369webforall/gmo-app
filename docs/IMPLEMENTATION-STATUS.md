# GrowMeOnline implementation status

**Updated:** 7 December 2026
**Target:** v2.6 connected supplier/client account and business-profile scope  
**Status vocabulary:** `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `IN_REVIEW`, `DONE`

This is a repository snapshot, not a claim of production readiness. See [`IMPLEMENTATION-PLAN.md`](./IMPLEMENTATION-PLAN.md) for the ordered work and acceptance criteria.

The saved [chatbot development and review plan](./CHATBOT-DEVELOPMENT-PLAN.md)
records the next synthetic acceptance and release gates. The
[hosting and load-balancing plan](./HOSTING-LOAD-BALANCING-PLAN.md) is
preparation only; a local Redis lab exists, but multi-instance deployment is
not yet approved or ready.

## Workstream status

| Workstream                     | Status      | Current evidence / remaining work                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Foundation and audit        | IN_PROGRESS | Phase 0 audit and platform ADR exist; `docs/TECH-STACK.md` now records the checked-in stack and environment boundary. Complete migration/test baseline work remains.                                                                                                                                                                             |
| B. Identity and authentication | IN_PROGRESS | Better Auth supports signup, sign-in/out, email verification and password reset. Signup and verification callbacks now continue to the client profile; account security tests and complete rate-limit coverage remain.                                                                                                                           |
| C. Supplier registration       | IN_PROGRESS | Added verified-user owner-scoped drafts, submission, review feedback, and resubmission. The synthetic Pretoria Plumbing profile exists in `PENDING_APPROVAL`, unverified and non-indexable. Synthetic owner sign-in succeeded; full lifecycle acceptance remains unverified. |
| D. Client registration/account | IN_PROGRESS | Homepage now links directly to client signup. After email verification, `/dashboard/client` creates the one-to-one `Client` profile idempotently; profile updates, account-scoped enquiry pages, verified-email guest linking and visible privacy-action feedback are implemented. Retention execution remains an approved operational workflow. |
| E. Supplier business page      | IN_PROGRESS | Public `/b/[slug]` pages include offerings, JSON-LD, and admin-approved media; approved/verified/indexable filtering, sitemap eligibility, and slug history redirects are implemented. Contact name, phone, email, and website now require separate supplier opt-ins and default private; public responses are sanitized before rendering. Full approved-profile browser acceptance remains gated on authenticated synthetic accounts. |
| F. Supplier profile data/media | IN_PROGRESS | Added browser/server WebP compression, authenticated owner uploads to Bunny HTTP Storage, private pending delivery, owner removal, and an admin approval gate. Unit tests cover private access and failed-upload recovery; admin archive/restore browser acceptance passes. The synthetic profile's upload attempt returned 502 and created a `FAILED` media record; a read-only check found no Bunny object. Its `PENDING_APPROVAL` status must be changed to `CHANGES_REQUESTED` before owner uploads are allowed. Full media lifecycle acceptance, orphan reconciliation, and approved retention/deletion policy remain. |
| G. Admin supplier operations   | IN_PROGRESS | Supplier register, create/edit, review, audit, separate public indexability, private preview, category/location management, and audited soft archive/restore exist. Restored suppliers return to a private draft and require fresh review. Admins can preview, approve, remove and audit public supplier images. |
| H. SEO and discovery           | IN_PROGRESS | Public supplier metadata, sitemap, robots, structured data and indexable public filtering exist. Slug history redirects preserve old URLs; category/location doorway and image SEO remain.                                                                                                                                                       |
| I. Account-linked enquiries    | IN_PROGRESS | Guest guided and supplier-targeted enquiries share a canonical model/service. Signed-in enquiries associate with a verified user's `Client`; verified account email automatically claims matching guest enquiries with no phone-only linking.                                                                                                    |
| J. Subscription/entitlement    | BLOCKED     | Five-assignment quota ledger exists. Paid subscription/payment models and checkout are absent; provider and billing terms require owner approval. Do not activate payments.                                                                                                                                                                      |
| K. Blog and homepage content   | DONE        | Four published articles are seeded into the blog schema and served through local archive, category, detail, metadata, structured-data, and sitemap routes. Homepage feature and latest-article sections are integrated. No admin authoring CMS is included. |
| L. Public UI audit             | IN_PROGRESS | Started the 7 December page-by-page audit fixes: normalized the site origin, corrected title suffixes and signup metadata, improved closed-intake navigation, handled out-of-range directory pages, and removed generic/empty supplier-profile content. Notification capture, sticky mobile CTA, full homepage restructuring, blog polish, and supplier content review remain. |
| Quality and release gates      | IN_PROGRESS | 23 unit tests, lint, production build, and all 14 public browser checks pass. `npx tsc --noEmit` currently reports five existing `AdminAuditAction` type errors in admin audit/supplier files; no errors point to the UI changes. The synthetic owner can sign in, but the full supplier lifecycle and media journey remain incomplete. |

## Current safeguards and constraints

- AI chat is disabled by default and cannot bypass closed pilot intake. A separate chat-lead schema and n8n notification queue have synthetic database and desktop/mobile browser coverage, including provider failure and closed-intake checks. Production use additionally requires privacy review, a working five-minute maintenance schedule, configured and tested OpenAI/n8n services, and separate launch approval. The scheduler is operationally responsible for deletion after three days of inactivity.
- Public enquiry intake is closed by default and also requires five eligible suppliers per category/city.
- The 1 December 2026 coverage report found `1/6` combinations ready: Plumbing/Pretoria has six eligible suppliers. Simulation suppliers are excluded; refresh with `npm run db:pilot-readiness` before any launch decision.
- Supplier-specific requests are restricted to the selected supplier unless customer approval for an alternative is obtained.
- Dispatch writes quota, audit, and outbox records transactionally; outbox events do not send provider messages.
- Public visibility requires an approved, verified, active, non-deleted supplier.
- Admin supplier archiving is reversible and audited; restoration resets approval, verification, indexability, and public contact preferences so records cannot become public without a fresh review.
- Supplier contact fields are private by default. Each field is returned publicly only after an explicit supplier opt-in; pending review allows revoking, not adding, public fields.
- Development remains local. The authorized Neon database is for testing only, not live customer/supplier records; production deployment and destructive resets require separate approval.
- Do not enable live intake, payment collection, uploads, or automated messaging until the relevant owner decisions and launch gates are complete.
- Local student testing: `.env.local` enables the public enquiry intake flag and `.env` enables the Bunny media upload path. Public server-side coverage and verified-owner/server authorization gates remain active; production deployment and live message automation remain disabled.

## Verification evidence

| Check                             | Latest recorded result                                                                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                        | Pass: 23 unit tests, including supplier resubmission/edit eligibility, per-field public contact filtering, private media access, and failed-upload recovery.                                       |
| `npm run lint`                    | Pass.                                                                                                                                                                                           |
| `npm run build`                   | Pass; Prisma client generated and Next.js 16 generated all 37 routes.                                                                                                                          |
| Reconciliation command guard      | Pass: `npm run db:reconcile-media` refuses to run unless both reconciliation and Bunny upload flags are explicitly enabled; no objects or records are modified by the guard check. |
| Prisma migration status           | Pass on retry: all 24 migrations are applied to the configured Neon test database.                                                                                                                                                                              |
| PostgreSQL integration tests      | Pass: client/enquiry isolation, cross-owner supplier isolation, and private-by-default contact persistence verified in rolled-back transactions.                                                                                                               |
| Playwright smoke suite            | Pass: all 14 public browser checks after the UI changes. The full supplier/profile/media journey is still unverified. A separate synthetic owner upload attempt returned 502; the failed asset is marked `FAILED`, and no storage object was found. Google OAuth remains unverified. |
| Blog content and homepage delivery | Pass: four seeded articles; local archive, category filtering, article rendering, metadata, sitemap, and homepage links verified by targeted Playwright tests. |
| UI audit quick wins | Pass: sitemap-origin normalization, page-title cleanup, profile empty-state cleanup, and closed-intake next steps. Verified with 14 public Playwright checks, `npm run lint`, `npm test` (23 passed), and `npm run build` (37 routes generated). TypeScript remains blocked by five existing admin audit/supplier action enum mismatches. |
| Supplier onboarding validation    | Status guards, draft audit events, changes-request feedback, contact preferences, TypeScript, and Oxlint pass. The expanded owner/admin browser journey includes profile visibility, owner/admin private previews, upload/removal, moderation, public delivery, metadata/sitemap, audit checks, and cross-owner media isolation; execution remains pending valid synthetic owner credentials. |
| `npm run db:pilot-supply-test`    | Pass: five-supplier gate verified in a transaction; rollback confirmed and no test supplier rows persisted.                                                                                       |
| `npm run db:pilot-simulate`       | Pass: 3 simulated suppliers, availability responses, dispatches, quota entries, history transitions, and outbox events verified. Simulation rows persist and are marked; no messages were sent. |
| `npm run db:pilot-readiness`      | 1 December refresh: `1/6` combinations ready. Plumbing/Pretoria has 6; Plumbing/Johannesburg and Handyman/Johannesburg each have 0; Electrical/Johannesburg, Electrical/Pretoria, and Handyman/Pretoria each have 1. |
| Client registration flow          | Signup and verification callbacks target `/dashboard/client`; profile and deletion actions return visible status. Actual email delivery still depends on valid Mailjet sender configuration.     |
| Database integration / Playwright | Three database tests pass in rolled-back transactions; the five-supplier gate test also passes and verifies rollback. Admin dashboard and archive/restore browser checks pass. The synthetic owner can sign in. The existing synthetic supplier is `PENDING_APPROVAL`; media uploads are blocked in this state until an admin requests changes. |

## Remaining acceptance gates — 1 December 2026

### Before authenticated browser testing

- Use only verified synthetic supplier-owner and admin accounts in ignored local environment files. Admin and owner sign-in have both succeeded in scoped browser checks. Rotate any credentials previously pasted into chat and keep replacements only in ignored local configuration.
- Run the full browser suite for save/submit, review feedback/resubmission, approval/indexability, media preview/upload/removal/moderation, and cross-owner isolation against a disposable test database.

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
