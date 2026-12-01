import assert from 'node:assert/strict';
import test from 'node:test';
import { sendMailjetEmail } from './mailjet';

const mailjetEnvKeys = [
  'MAILJET_API_KEY',
  'MAILJET_SECRET_KEY',
  'MAILJET_SENDER_EMAIL',
  'EMAIL_SENDER_NAME'
] as const;

test('sends email content and sender details through Mailjet v3.1', async () => {
  const originalEnv = Object.fromEntries(
    mailjetEnvKeys.map((key) => [key, process.env[key]])
  );
  const originalFetch = globalThis.fetch;
  process.env.MAILJET_API_KEY = 'test-api-key';
  process.env.MAILJET_SECRET_KEY = 'test-secret-key';
  process.env.MAILJET_SENDER_EMAIL = 'verified@example.com';
  process.env.EMAIL_SENDER_NAME = 'GrowMeOnline';

  globalThis.fetch = async (input, init) => {
    assert.equal(input, 'https://api.mailjet.com/v3.1/send');
    assert.equal(init?.method, 'POST');
    assert.equal(
      new Headers(init?.headers).get('Authorization'),
      `Basic ${Buffer.from('test-api-key:test-secret-key').toString('base64')}`
    );
    assert.deepEqual(JSON.parse(String(init?.body)), {
      Messages: [
        {
          From: { Email: 'verified@example.com', Name: 'GrowMeOnline' },
          To: [{ Email: 'user@example.com' }],
          Subject: 'Verify your email',
          HTMLPart: '<p>Verify</p>',
          TextPart: 'Verify',
          ReplyTo: { Email: 'support@example.com' }
        }
      ]
    });

    return Response.json({ Messages: [{ Status: 'success' }] });
  };

  try {
    await sendMailjetEmail({
      to: 'user@example.com',
      subject: 'Verify your email',
      html: '<p>Verify</p>',
      text: 'Verify',
      replyTo: 'support@example.com'
    });
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of mailjetEnvKeys) {
      const value = originalEnv[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});
