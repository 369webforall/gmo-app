# Coolify hosting and load-balancing preparation

**Status: local lab only.** No hosted server, deployment, load balancer,
database, or scheduler has been provisioned. The application is not yet ready
for multiple production instances.

## Proposed direction

The initial target is one Contabo VPS managed through Coolify Cloud, with a
reverse proxy in front of the Next.js app and a separately managed PostgreSQL
database, n8n, and image storage. The database and n8n may eventually run on
the same VPS, but their placement and backup arrangements need approval.
Existing supplier media uses Bunny Storage; do not replace it with MinIO or
local volumes without a separate migration and authorization design.

One host with multiple web processes is **not high availability**: the host,
proxy, network, or a colocated database can still fail together. More replicas
do not increase the VPS's CPU or RAM. The quoted service RAM allocations are
planning estimates, not measured capacity or guaranteed free headroom.

Contabo currently lists Cloud VPS 8 with shared 8 vCPUs, 24 GB RAM and 300 GB
SSD; confirm the selected offer and storage type before purchase. Coolify
Cloud lists a $5/month base for two servers, with extra servers charged
separately; recheck current pricing and billing terms before purchase.

## Prepared application commands

- `npm run build` generates the Prisma client and builds the app.
- `npm run db:migrate:deploy` applies pending migrations. Run it **once per
  release**, as a controlled deployment job against the explicitly approved
  target, before starting the new web release. Stop the release on failure.
- `npm run start:web` starts Next.js on `0.0.0.0` without running migrations;
  use this command for each web instance.
- `npm start` is intentionally unchanged for existing deployments and still
  runs migrations at startup. Do not use it as the replica command.
- `npm run chat:maintenance` is a separate scheduled job, not a web startup
  command. Run one non-overlapping scheduled invocation at least every five
  minutes with the same database, required secrets, `tsx`, and generated
  Prisma client. Monitor failures and backlog; it must not be multiplied by
  the number of web replicas.

Do not run the migration command until the target is approved and backups and
the release plan have been checked. Use backward-compatible expand/contract
schema changes when old and new web versions overlap.

## Local shared-cache lab

The Redis-backed handler is enabled only with `GMO_CACHE_LAB_ENABLED=true`.
It uses a separate `.next-cache-lab` build directory and requires a loopback
Redis URL, a `gmo-lab-<lowercase letters or digits>:` cache prefix, and a
loopback PostgreSQL database named `gmo_synthetic` with a
`scaling_test_<lowercase letters or digits>` schema. Otherwise the config
fails. This is a test-only configuration, **not a hosting configuration**.
With the flag unset, the existing Next.js cache behavior is unchanged.

The lab uses `@mrjasonroy/cache-components-cache-handler` 16.4.6 for both
Next.js cache interfaces, with `ioredis`. Keep the handler's Next.js minor
version compatible when upgrading either package. This candidate can serve
per-process fallback entries during a Redis outage and queues invalidations
in process memory until reconnection; a process failure can lose those
invalidations. That is not sufficient for production visibility or
authorization-sensitive changes. Redis-outage safety and durable
invalidation are unresolved release blockers; do not enable multi-instance
production on the basis of this lab.

To repeat the lab, start dedicated local Redis and PostgreSQL services
accessible only on loopback. Use a disposable `gmo_synthetic` database and
your own unused ports and schema. In PowerShell, substitute those local
values below; never use the hosted or a shared database:

```powershell
$env:SCALING_TEST_DATABASE_URL = 'postgresql://synthetic:synthetic@127.0.0.1:<postgres-port>/gmo_synthetic?schema=scaling_test_<suffix>'
$env:DATABASE_URL = $env:SCALING_TEST_DATABASE_URL
$env:REDIS_URL = 'redis://127.0.0.1:<redis-port>'
$env:CACHE_KEY_PREFIX = 'gmo-lab-<suffix>:'
$env:GMO_CACHE_LAB_ENABLED = 'true'
$env:BETTER_AUTH_SECRET = 'synthetic-only-secret-for-local-cache-lab-123456'
$env:BETTER_AUTH_URL = 'http://127.0.0.1:31880'
$env:NEXT_PUBLIC_BASE_URL = $env:BETTER_AUTH_URL
$env:NEXT_PUBLIC_APP_URL = $env:BETTER_AUTH_URL
$env:GMO_CHAT_ENABLED = 'false'
$env:GMO_PILOT_INTAKE_ENABLED = 'false'
$env:BUNNY_MEDIA_UPLOADS_ENABLED = 'false'
npm run db:migrate:deploy
npm run build
npm run test:cache-lab
```

The migration command writes to the specified test schema. Confirm the
database target before running it. The lab test starts and stops two local
Next.js processes, a test-only round-robin proxy and a mock AI provider. It
tests Redis page-cache writes, cross-process explicit and soft-tag
invalidation through the handler, cross-instance sign-in and chat sessions,
incremental mock-provider output, routing after a process is explicitly
removed, and one independently invoked retention job. It also checks that
the migration count did not change when the web processes started.

These checks do **not** prove Next.js `revalidatePath` across real admin
actions, automatic proxy health checks, actual Server Actions across
instances, scheduling/non-overlap, Redis outage recovery, or production
load/availability. The proxy and provider are test-only; the test does not
send real messages. Stop only the local services you created for this lab
when finished.

## Multi-instance blockers

Complete and test these before enabling more than one serving instance,
including temporary rolling-update overlap:

1. **Cache and invalidation:** Next.js Cache Components and the server/ISR
   cache have separate handler interfaces. Assess both and implement/test
   production-safe shared cache storage and cross-instance tag/path invalidation where needed,
   including `refreshTags`. The current default caches are instance-local;
   this app calls `revalidatePath` after admin and supplier changes. Verify
   that changed, unpublished, and private content cannot remain visible from a
   different instance. Do not assume a shared filesystem alone solves tag
   coordination.
2. **Identical builds and secrets:** build the image once and run the same
   image for all replicas. Keep Better Auth/chat signing secrets and configured
   public origins consistent. Set a stable, secret
   `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build time (base64-encoded AES key
   of 16, 24, or 32 bytes). Set `NEXT_DEPLOYMENT_ID` per release at build
   time, and plan deployment-aware routing or retained assets for old and new
   versions. A deployment ID detects some version skew; it is not itself a
   traffic router or a guarantee against failed old assets/actions.
3. **Proxy and streams:** choose and configure the actual traffic layer, TLS,
   backend health checks and draining. Test streamed AI responses and App
   Router output end to end without proxy buffering. Preserve the public
   `Host` and protocol; only trust forwarded client IPs from controlled
   proxies, and strip untrusted incoming forwarding headers.
4. **Database and jobs:** size per-process PostgreSQL connection pools and
   connection limits for all web instances, the scheduler, migrations, and
   admin access. Verify migrations execute once, the maintenance scheduler
   does not overlap, and notification delivery is idempotent. Shared
   database-backed rate limits must remain effective across instances.
5. **Storage and authorization:** keep sessions and application data shared,
   and ensure the existing authorized Bunny media path works from every
   instance. Do not use instance-local uploaded files. Preserve private cache
   controls and verify cross-user isolation.
6. **Readiness and operations:** configure `/api/health` as a readiness check:
   it tests PostgreSQL connectivity and returns 503 when unavailable, not the
   health of OpenAI, n8n, Bunny, or the maintenance scheduler. Monitor these
   dependencies separately; avoid treating a database outage as a reason for
   uncontrolled container restart loops. Verify graceful shutdown and that
   in-flight requests drain before termination.

## Future validation and rollout

1. Approve an isolated staging topology, a build/registry approach, secret
   storage, backup/restore procedures, resource budgets, and an explicit
   acceptance threshold for latency, error rate and concurrent traffic.
2. Test the build and separate migration job against a disposable database;
   verify a failed migration blocks rollout and no web instance migrates.
3. Exercise two instances behind the chosen proxy with fictional data:
   alternate requests between instances; check sign-in, server actions,
   privacy, lead capture, cross-instance invalidation, streaming, rate limits,
   health removal, recovery, graceful shutdown, and rollback/version overlap.
   Test the five-minute maintenance schedule and webhook deduplication.
4. Load-test representative app, build, database, image, and n8n workloads
   together; measure CPU, memory including build peaks, disk/IOPS, database
   connections, and 95th/99th percentile latency. Set limits and leave
   measured operating headroom; do not rely on the suggested RAM estimates.
5. Before any real deployment, approve firewall/TLS, off-host encrypted
   backups and a restore drill, monitoring/alerts, secrets, database placement,
   maintenance ownership, rollback, and a separate launch decision. Keep
   pilot intake and chat disabled until their own gates pass.

Coolify's current documentation says its Docker Swarm integration is
deprecated, and its multi-server application feature does not support Compose
applications or automatically distribute traffic. Choose the supported
single-host proxy/replica approach only after checking the Coolify version;
for later multi-server operation, use a supported application deployment and
an external load balancer. No load-balancer configuration has been enabled or
claimed production-ready here.

References: [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting),
[Coolify multi-server deployments](https://coolify.io/docs/core/infrastructure/scaling/multi-server-deployments),
[Coolify rolling updates](https://coolify.io/docs/applications/deployments/rolling-updates),
[Contabo VPS](https://docs.contabo.com/docs/servers-hosting/vps/), and
[Coolify pricing](https://coolify.io/pricing).
