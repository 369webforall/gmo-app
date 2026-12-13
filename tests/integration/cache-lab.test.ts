import assert from 'node:assert/strict';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createServer, request as httpRequest, type Server } from 'node:http';
import { createServer as createTcpServer, type Server as TcpServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { hashPassword } from 'better-auth/crypto';
import Redis from 'ioredis';
import { Pool } from 'pg';

const execFileAsync = promisify(execFile);
const enabled = process.env.GMO_CACHE_LAB_ENABLED === 'true';
const databaseUrl = process.env.SCALING_TEST_DATABASE_URL;
const redisUrl = process.env.REDIS_URL;

function assertLocalLab() {
  assert.ok(databaseUrl && databaseUrl === process.env.DATABASE_URL);
  const database = new URL(databaseUrl);
  assert.ok(['localhost', '127.0.0.1'].includes(database.hostname));
  assert.equal(database.pathname, '/gmo_synthetic');
  const schema = database.searchParams.get('schema');
  assert.ok(schema && /^scaling_test_[a-z0-9]+$/.test(schema));
  assert.ok(redisUrl);
  const redis = new URL(redisUrl);
  assert.ok(['localhost', '127.0.0.1'].includes(redis.hostname));
  assert.ok(['redis:', 'rediss:'].includes(redis.protocol));
  assert.match(process.env.CACHE_KEY_PREFIX ?? '', /^gmo-lab-[a-z0-9]+:$/);
  return schema;
}

async function listen(server: TcpServer) {
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return address.port;
}

async function close(server: TcpServer) {
  if (!server.listening) return;
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
}

async function availablePort() {
  const server = createTcpServer();
  const port = await listen(server);
  await close(server);
  return port;
}

async function waitForWeb(port: number, child: ChildProcess) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error('Lab web process exited.');
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (response.ok) return;
    } catch {
      // The server may not have bound its port yet.
    }
    await delay(200);
  }
  throw new Error('Lab web process did not become ready.');
}

async function stopChild(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const stopped = new Promise<void>((resolve) => child.once('exit', () => resolve()));
  child.kill();
  await stopped;
}

async function probe(action: string, key: string, tag: string) {
  const { stdout } = await execFileAsync(
    process.execPath,
    ['tests/fixtures/cache-lab-probe.mjs', action, key, tag],
    { env: process.env, timeout: 15_000 }
  );
  const line = stdout.split(/\r?\n/).find((item) => item.startsWith('RESULT '));
  assert.ok(line, 'Cache probe did not return a result.');
  return JSON.parse(line.slice('RESULT '.length)) as unknown;
}

test(
  'isolated cache and two web instances share state without startup migrations',
  {
    skip: enabled ? false : 'Set GMO_CACHE_LAB_ENABLED=true for the isolated lab.',
    timeout: 120_000
  },
  async () => {
    const schema = assertLocalLab();
    const suffix = randomUUID();
    const explicitTag = `synthetic:${suffix}`;
    const softTag = `_N_T_/synthetic-${suffix}`;
    const cacheKey = `synthetic:${suffix}`;

    await probe('set', cacheKey, explicitTag);
    assert.equal(await probe('get', cacheKey, ''), 'synthetic-value');
    await delay(20);
    await probe('invalidate', '', explicitTag);
    assert.equal(await probe('get', cacheKey, ''), null);
    const writtenAt = await probe('set', `${cacheKey}:soft`, '');
    assert.equal(typeof writtenAt, 'number');
    await delay(20);
    await probe('invalidate', '', softTag);
    const expiration = await probe('expiration', '', softTag);
    assert.equal(typeof expiration, 'number');
    assert.ok((expiration as number) >= (writtenAt as number));

    const database = new Pool({ connectionString: databaseUrl });
    assert.ok(redisUrl);
    const redis = new Redis(redisUrl, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0
    });
    const email = `scaling-${suffix}@example.invalid`;
    const userId = randomUUID();
    const password = 'Synthetic-lab-password-123!';
    const children: ChildProcess[] = [];
    let proxy: Server | undefined;
    let model: Server | undefined;
    let providerFinished = false;
    try {
      await database.query(
        `INSERT INTO "${schema}"."user" ("id", "name", "email", "emailVerified", "updatedAt")
         VALUES ($1, $2, $3, true, NOW())`,
        [userId, 'Synthetic Lab User', email]
      );
      await database.query(
        `INSERT INTO "${schema}"."account" ("id", "accountId", "providerId", "userId", "password", "updatedAt")
         VALUES ($1, $2, 'credential', $2, $3, NOW())`,
        [randomUUID(), userId, await hashPassword(password)]
      );

      model = createServer((request, response) => {
        request.resume();
        request.on('end', () => {
          response.writeHead(200, { 'Content-Type': 'text/event-stream' });
          const events = [
            { type: 'response.created', response: { id: 'resp_test', created_at: 1, model: 'gpt-4o-mini' } },
            { type: 'response.output_item.added', output_index: 0, item: { type: 'message', id: 'msg_test' } },
            { type: 'response.output_text.delta', item_id: 'msg_test', output_index: 0, delta: 'Synthetic response.' }
          ];
          for (const event of events)
            response.write(`data: ${JSON.stringify(event)}\n\n`);
          setTimeout(() => {
            response.write(`data: ${JSON.stringify({ type: 'response.output_item.done', output_index: 0, item: { type: 'message', id: 'msg_test' } })}\n\n`);
            response.write(`data: ${JSON.stringify({ type: 'response.completed', response: {} })}\n\n`);
            providerFinished = true;
            response.end('data: [DONE]\n\n');
          }, 1000);
        });
      });
      const modelPort = await listen(model);
      const ports = [await availablePort(), await availablePort()];
      assert.notEqual(ports[0], ports[1]);
      let nextBackend = 0;
      proxy = createServer((request, response) => {
        const available = ports
          .map((port, index) => ({ port, child: children[index] }))
          .filter(({ child }) => child && !child.killed && child.exitCode === null);
        if (!available.length) {
          response.writeHead(503).end();
          return;
        }
        const target = available[nextBackend++ % available.length];
        const upstream = httpRequest(
          {
            host: '127.0.0.1',
            port: target.port,
            method: request.method,
            path: request.url,
            headers: request.headers
          },
          (upstreamResponse) => {
            response.writeHead(upstreamResponse.statusCode ?? 502, {
              ...upstreamResponse.headers,
              'x-lab-backend': String(target.port)
            });
            upstreamResponse.pipe(response);
          }
        );
        upstream.on('error', () => response.destroy());
        request.pipe(upstream);
      });
      const proxyPort = await listen(proxy);
      const origin = `http://127.0.0.1:${proxyPort}`;
      const env = {
        ...process.env,
        BETTER_AUTH_URL: origin,
        NEXT_PUBLIC_BASE_URL: origin,
        NEXT_PUBLIC_APP_URL: origin,
        BETTER_AUTH_SECRET: 'synthetic-only-secret-for-local-cache-lab-123456',
        GMO_CHAT_ENABLED: 'true',
        GMO_PILOT_INTAKE_ENABLED: 'true',
        GMO_CHAT_MAINTENANCE_ENABLED: 'true',
        OPENAI_API_KEY: 'synthetic-only',
        OPENAI_BASE_URL: `http://127.0.0.1:${modelPort}/v1`,
        CHAT_N8N_WEBHOOK_URL: 'https://example.invalid/webhook',
        CHAT_N8N_WEBHOOK_SECRET: 'synthetic-only',
        BUNNY_MEDIA_UPLOADS_ENABLED: 'false'
      };
      const migrationsBefore = await database.query(
        `SELECT COUNT(*)::int AS count FROM "${schema}"."_prisma_migrations"`
      );
      for (const port of ports) {
        const child = spawn(
          process.execPath,
          ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)],
          { env, stdio: 'ignore' }
        );
        children.push(child);
      }
      await Promise.all(ports.map((port, index) => waitForWeb(port, children[index])));
      const migrationsAfter = await database.query(
        `SELECT COUNT(*)::int AS count FROM "${schema}"."_prisma_migrations"`
      );
      assert.equal(migrationsAfter.rows[0].count, migrationsBefore.rows[0].count);

      const firstPage = await fetch(`${origin}/privacy`);
      assert.equal(firstPage.status, 200);
      await firstPage.text();
      const secondPage = await fetch(`${origin}/privacy`);
      assert.equal(secondPage.status, 200);
      await secondPage.text();
      assert.notEqual(firstPage.headers.get('x-lab-backend'), secondPage.headers.get('x-lab-backend'));
      await redis.connect();
      let foundPageCache = false;
      for (let attempt = 0; attempt < 20 && !foundPageCache; attempt++) {
        let cursor = '0';
        do {
          const [nextCursor, keys] = await redis.scan(
            cursor,
            'MATCH',
            `${process.env.CACHE_KEY_PREFIX}*:page:*`,
            'COUNT',
            100
          );
          cursor = nextCursor;
          foundPageCache ||= keys.length > 0;
        } while (cursor !== '0' && !foundPageCache);
        if (!foundPageCache) await delay(100);
      }
      assert.ok(foundPageCache, 'Next.js did not write its page cache to Redis.');

      const signIn = await fetch(`${origin}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      assert.equal(signIn.status, 200);
      const authCookie = signIn.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
      assert.ok(authCookie);
      const session = await fetch(`${origin}/api/auth/get-session`, {
        headers: { cookie: authCookie }
      });
      assert.equal(session.status, 200);
      assert.notEqual(session.headers.get('x-lab-backend'), signIn.headers.get('x-lab-backend'));
      assert.equal((await session.json()).user.email, email);

      const start = await fetch(`${origin}/api/chat/session`, {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ accepted: true })
      });
      assert.equal(start.status, 200);
      const chatCookie = start.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
      const chat = await fetch(`${origin}/api/chat`, {
        method: 'POST',
        headers: { origin, cookie: chatCookie, 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', parts: [{ type: 'text', text: `Please contact ${email}` }] }]
        })
      });
      assert.equal(chat.status, 200);
      assert.notEqual(chat.headers.get('x-lab-backend'), start.headers.get('x-lab-backend'));
      assert.ok(chat.body);
      const reader = chat.body.getReader();
      let output = '';
      let streamedTextBeforeCompletion = false;
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        output += new TextDecoder().decode(next.value);
        if (output.includes('Synthetic response') && !providerFinished) {
          streamedTextBeforeCompletion = true;
        }
      }
      assert.match(output, /Synthetic response/);
      assert.ok(streamedTextBeforeCompletion, 'Proxy buffered the model response.');
      const lead = await database.query(
        `SELECT "id" FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      assert.equal(lead.rowCount, 1);
      await database.query(`DELETE FROM "${schema}"."chat_lead" WHERE "email" = $1`, [email]);

      await stopChild(children[0]);
      const afterStop = await fetch(`${origin}/api/auth/get-session`, {
        headers: { cookie: authCookie }
      });
      assert.equal(afterStop.status, 200);
      assert.equal((await afterStop.json()).user.email, email);

      const leadId = randomUUID();
      await database.query(
        `INSERT INTO "${schema}"."chat_lead" ("id", "conversationHash", "privacyNoticeVersion", "privacyAcceptedAt", "lastActivityAt", "updatedAt")
         VALUES ($1, $2, 'synthetic', NOW(), '2000-01-01', NOW())`,
        [leadId, randomUUID()]
      );
      const pending = await database.query(`SELECT COUNT(*)::int AS count FROM "${schema}"."chat_lead_notification" WHERE "deliveredAt" IS NULL`);
      assert.equal(pending.rows[0].count, 0);
      const maintenance = await execFileAsync(
        process.execPath,
        ['node_modules/tsx/dist/cli.mjs', 'prisma/chat-maintenance.ts'],
        { env, timeout: 30_000 }
      );
      assert.match(maintenance.stdout, /Deleted 1 expired chat lead/);
      assert.equal((await database.query(`SELECT "id" FROM "${schema}"."chat_lead" WHERE "id" = $1`, [leadId])).rowCount, 0);
    } finally {
      await Promise.all(children.map(stopChild));
      if (proxy) await close(proxy);
      if (model) await close(model);
      redis.disconnect();
      await database.query(`DELETE FROM "${schema}"."chat_lead" WHERE "email" = $1`, [email]);
      await database.query(`DELETE FROM "${schema}"."user" WHERE "id" = $1`, [userId]);
      await database.end();
    }
  }
);
