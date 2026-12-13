import { createServer, type Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { Pool } from 'pg';

test.describe('synthetic chat', () => {
  test.skip(
    process.env.CHAT_E2E_ENABLED !== 'true',
    'Use the isolated chat Playwright configuration.'
  );
  let mock: Server;

  test.beforeAll(async () => {
    mock = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk: Buffer) => {
        body += chunk.toString();
      });
      request.on('end', () => {
        if (body.includes('trigger synthetic outage')) {
          response.writeHead(503, { 'Content-Type': 'application/json' });
          response.end(
            JSON.stringify({ error: { message: 'Synthetic outage' } })
          );
          return;
        }
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        const events = [
          {
            type: 'response.created',
            response: { id: 'resp_test', created_at: 1, model: 'gpt-4o-mini' }
          },
          {
            type: 'response.output_item.added',
            output_index: 0,
            item: { type: 'message', id: 'msg_test' }
          },
          {
            type: 'response.output_text.delta',
            item_id: 'msg_test',
            output_index: 0,
            delta: 'Thanks! What services do you offer?'
          },
          {
            type: 'response.output_item.done',
            output_index: 0,
            item: { type: 'message', id: 'msg_test' }
          },
          { type: 'response.completed', response: {} }
        ];
        for (const event of events)
          response.write(`data: ${JSON.stringify(event)}\n\n`);
        response.end('data: [DONE]\n\n');
      });
    });
    await new Promise<void>((resolve, reject) => {
      mock.once('error', reject);
      mock.listen(31874, '127.0.0.1', resolve);
    });
  });

  test.afterAll(async () => {
    if (mock?.listening)
      await new Promise<void>((resolve, reject) =>
        mock.close((error) => (error ? reject(error) : resolve()))
      );
  });

  test('renders the runtime pilot state without hydration errors', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(
      page.getByText('Send an enquiry when you are ready')
    ).toBeVisible();
    await expect(
      page.getByText('Enquiry intake is currently closed')
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Open GrowMeOnline chat' })
      .click();
    await expect(
      page.getByRole('region', { name: 'Chat with GrowMeOnline' })
    ).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });

  test('asks for consent, streams responses, and saves one progressive lead', async ({
    page
  }) => {
    const email = `chat-${randomUUID()}@example.invalid`;
    const url = process.env.CHAT_TEST_DATABASE_URL;
    if (!url) throw new Error('Missing isolated test database URL.');
    const schema = new URL(url).searchParams.get('schema');
    if (!schema || !/^chat_test_[a-z0-9]+$/.test(schema)) {
      throw new Error('Invalid synthetic-test schema.');
    }
    const database = new Pool({ connectionString: url });
    try {
      await page.goto('/');
      await page
        .getByRole('button', { name: 'Open GrowMeOnline chat' })
        .click();
      const bounds = await page
        .getByRole('region', { name: 'Chat with GrowMeOnline' })
        .boundingBox();
      const viewport = page.viewportSize();
      if (!bounds || !viewport)
        throw new Error('Chat viewport is unavailable.');
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      await page
        .getByRole('button', { name: 'Register as a Supplier' })
        .click();
      await expect(
        page.getByText('Please accept the chat privacy notice before sending.')
      ).toBeVisible();
      await page.getByRole('checkbox').check();
      await page
        .getByRole('button', { name: 'Register as a Supplier' })
        .click();
      await expect(
        page.getByText('Thanks! What services do you offer?')
      ).toBeVisible();
      await page
        .getByLabel('Your message')
        .fill(`Please contact me at ${email}`);
      await page
        .getByRole('region', { name: 'Chat with GrowMeOnline' })
        .getByRole('button', { name: 'Send message' })
        .click();
      await expect(
        page.getByText('Thanks! What services do you offer?')
      ).toHaveCount(2);
      await page.getByLabel('Your message').fill('My WhatsApp is 082 000 0001');
      await page
        .getByRole('region', { name: 'Chat with GrowMeOnline' })
        .getByRole('button', { name: 'Send message' })
        .click();
      await expect(
        page.getByText('Thanks! What services do you offer?')
      ).toHaveCount(3);
      const leads = await database.query<{ id: string }>(
        `SELECT "id", "phone" FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      expect(leads.rows).toHaveLength(1);
      expect(leads.rows[0]).toMatchObject({ phone: '+27820000001' });
      const notifications = await database.query(
        `SELECT "id" FROM "${schema}"."chat_lead_notification" WHERE "leadId" = $1`,
        [leads.rows[0].id]
      );
      expect(notifications.rows).toHaveLength(1);
    } finally {
      await database.query(
        `DELETE FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      await database.end();
    }
  });

  test('keeps a partial lead when the model provider fails', async ({
    page
  }) => {
    const email = `chat-${randomUUID()}@example.invalid`;
    const url = process.env.CHAT_TEST_DATABASE_URL;
    if (!url) throw new Error('Missing isolated test database URL.');
    const schema = new URL(url).searchParams.get('schema');
    if (!schema || !/^chat_test_[a-z0-9]+$/.test(schema)) {
      throw new Error('Invalid synthetic-test schema.');
    }
    const database = new Pool({ connectionString: url });
    try {
      await page.goto('/');
      await page
        .getByRole('button', { name: 'Open GrowMeOnline chat' })
        .click();
      await page.getByRole('checkbox').check();
      await page
        .getByLabel('Your message')
        .fill(`Email ${email}; trigger synthetic outage`);
      await page
        .getByRole('region', { name: 'Chat with GrowMeOnline' })
        .getByRole('button', { name: 'Send message' })
        .click();
      await expect(
        page.getByText('Chat could not respond. Please retry or use WhatsApp.')
      ).toBeVisible();
      const leads = await database.query(
        `SELECT "id" FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      expect(leads.rows).toHaveLength(1);
    } finally {
      await database.query(
        `DELETE FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      await database.end();
    }
  });

  test('rejects cross-origin session requests', async ({ request }) => {
    const crossOrigin = await request.post(
      'http://127.0.0.1:31873/api/chat/session',
      {
        headers: { Origin: 'https://example.invalid' },
        data: { accepted: true }
      }
    );
    expect(crossOrigin.status()).toBe(403);
  });
});
