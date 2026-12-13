import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createChatSession, verifyChatSession } from './chat-session';

test('chat consent sessions reject forged timestamps and signatures', () => {
  const secret = 'synthetic-test-secret';
  const cookie = createChatSession(secret);
  const session = verifyChatSession(cookie, secret);
  assert.ok(session);
  assert.ok(session.acceptedAt.getTime() <= Date.now());
  const [token, timestamp, expiry, signature] = cookie.split('.');
  assert.equal(
    verifyChatSession(
      `${token}.${Number(timestamp) - 1000}.${expiry}.${signature}`,
      secret
    ),
    null
  );
  assert.equal(
    verifyChatSession(
      `${token}.${timestamp}.${Date.now() - 1}.${signature}`,
      secret
    ),
    null
  );
  assert.equal(verifyChatSession(cookie, 'different-secret'), null);
  assert.equal(verifyChatSession('invalid', secret), null);
});
