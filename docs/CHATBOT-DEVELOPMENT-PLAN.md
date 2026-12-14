# Chatbot development and review plan

> Historical plan: the n8n-based preview and three-day retention described
> below have been superseded. The preview is not compatible with the current
> chatbot. See [TECH-STACK.md](./TECH-STACK.md#ai-chat-disabled-by-default)
> for current Chroma, PostgreSQL, five-day retention, and test instructions.

This plan preserves the agreed work and next steps. It does not authorize
production deployment, live intake, real customer testing, or enabling chat.

## Completed foundation

1. Reviewed the existing enquiry, supplier, privacy, and pilot workflows.
   Partial chat leads remain separate from enquiries; they do not authorize
   matching, dispatch, or supplier sharing.
2. Added a disabled-by-default, consent-first widget and streaming chat using
   OpenAI `gpt-4o-mini`, with WhatsApp and supplier onboarding paths. No
   booking link is shown without a real approved URL.
3. Added server-controlled chat identity, partial contact capture before model
   invocation, restricted admin access, database-backed rate limits, and an
   n8n notification queue. The notification contains event and lead IDs only.
4. Added a three-day inactivity retention job and synthetic unit, isolated
   database, and desktop/mobile browser tests. The browser tests use a local
   mock model; they do not measure actual model response quality.

See [TECH-STACK.md](./TECH-STACK.md#ai-chat-disabled-by-default) for the
configuration, test commands, and maintenance requirements.

## Local Docker preview

This preview is for fictional data only, not hosting or production. It uses
its own PostgreSQL and n8n volumes rather than Neon, a deterministic mock AI
provider, and a five-minute maintenance loop. The app and n8n use an
internal Docker network; a separate proxy exposes them on loopback. Redis is
present, but this single-app preview does not exercise the shared-cache lab
or prove load balancing. The widget's OpenAI consent text describes the
intended production configuration; the preview uses only the mock provider.
Do not use the WhatsApp link for synthetic testing: it opens an external service.

From the repository root, with Docker Desktop running:

```powershell
docker compose -f dev\chat-preview\compose.yaml up -d --build
```

For a fresh n8n volume, import and publish its test-only workflow once, then
restart n8n so it loads the published version:

```powershell
docker compose -f dev\chat-preview\compose.yaml exec -T n8n n8n import:workflow --input=/preview/n8n-workflow.json
docker compose -f dev\chat-preview\compose.yaml exec -T n8n n8n publish:workflow --id=gmoChatPreview01
docker compose -f dev\chat-preview\compose.yaml restart n8n
```

Open `http://localhost:31890` and use the chat bubble on a public page. Use
only fictional contacts such as `visitor@example.invalid`. The n8n editor is
available at `http://localhost:31891`; its initial setup may be required to
view the workflow. The app image must be rebuilt after source changes.

Stop the preview without deleting its volumes:

```powershell
docker compose -f dev\chat-preview\compose.yaml stop
```

Restart with `docker compose -f dev\chat-preview\compose.yaml up -d`. The
volumes retain synthetic data. Real OpenAI behavior, production n8n delivery,
external email, storage, and production readiness are not established by this
preview.

The local synthetic check covered consent, a starter reply, progressive email
and phone capture in one lead, notification delivery to n8n, and sequential
duplicate event handling. A landing-page hydration mismatch was corrected and
checked with pilot intake open and closed on desktop and mobile. Google sign-in
and the n8n Python runner are not configured in this preview.

## Next phases

### 1. Local review and readiness — next

- Review consent and privacy wording, authorization, prompt-injection
  handling, accessibility, mobile experience, escalation, lead quality, and
  conversion friction. Check that the advisor remains concise, asks one
  question at a time, and does not invent service or booking details.
- Verify partial contact saves, conversation isolation, updates without
  duplicates, retries, invalid contacts, concurrent requests, and
  provider/database failures. Never claim a save succeeded when it failed.
- Evaluate possible improvements against synthetic results; do not connect chat
  leads to supplier dispatch or existing enquiry flows without an approved
  conversion and consent design.
- Decide with the owner what, if anything, n8n should do after a lead arrives.
  The local workflow currently only validates and deduplicates notifications;
  it does not send messages.
- Re-run the production dependency audit and review privacy, access, retention,
  backups, logs, abuse and cost controls before release.

### 2. Hosting and staging acceptance — later

- Do not provision hosting yet. After hosting is separately approved, use an
  isolated staging environment, fictional contacts, a disposable database, and
  test-only credentials to exercise real OpenAI and the approved n8n workflow.
  Assess response quality, streaming, partial persistence, webhook
  authentication, retries, failure recovery, and event-ID deduplication.
  No real messages to visitors or suppliers are permitted.
- Repeat the integration and desktop/mobile browser checks, including
  closed-pilot gating. The local mock tests do not establish real-model quality.
- Test that the externally scheduled maintenance job runs at least every five
  minutes, alerts on failures/backlog, and deletes inactive leads on the first
  successful run after 72 hours. The application cannot prove that the
  scheduler is operating.
- Follow the staging, backup, monitoring, and multi-instance blockers in the
  [hosting plan](./HOSTING-LOAD-BALANCING-PLAN.md).

### 3. Release decision

- Resolve or explicitly assess dependency advisories and review OpenAI and
  n8n processing terms and incident procedures before launch.
- Run the focused tests, lint, type-check, and production build. Record
  results and remaining issues in [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md).

### 4. Controlled pilot, only after approval

- Confirm supplier coverage and the existing pilot-intake gate, operational
  maintenance scheduling, provider configuration, notification delivery, and
  owner/privacy approval. Chat remains disabled until all gates are met.
- Agree on pilot scope and monitoring before enabling the feature. After an
  approved pilot, review outcomes and prioritize improvements; do not assume
  synthetic results establish conversion or production capacity.
