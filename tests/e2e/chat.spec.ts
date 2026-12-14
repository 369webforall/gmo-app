import { createServer, type Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { Pool } from 'pg';
import { ChromaClient } from 'chromadb';

test.describe('synthetic chat', () => {
  test.skip(
    process.env.CHAT_E2E_ENABLED !== 'true',
    'Use the isolated chat Playwright configuration.'
  );
  let mock: Server;
  let chroma: ChromaClient;
  let collectionCreated = false;
  let modelRequest = '';
  const collectionName = process.env.CHAT_KNOWLEDGE_COLLECTION;

  test.beforeAll(async () => {
    mock = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk: Buffer) => {
        body += chunk.toString();
      });
      request.on('end', () => {
        if (request.url === '/v1/embeddings') {
          response.writeHead(200, { 'Content-Type': 'application/json' });
          response.end(
            JSON.stringify({
              object: 'list',
              data: [
                {
                  object: 'embedding',
                  index: 0,
                  embedding: Array(1536).fill(0.01)
                }
              ],
              model: 'text-embedding-3-small',
              usage: { prompt_tokens: 1, total_tokens: 1 }
            })
          );
          return;
        }
        if (body.includes('trigger synthetic outage')) {
          response.writeHead(503, { 'Content-Type': 'application/json' });
          response.end(
            JSON.stringify({ error: { message: 'Synthetic outage' } })
          );
          return;
        }
        modelRequest = body;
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
    const url = new URL(process.env.CHAT_TEST_CHROMA_URL || '');
    if (!collectionName || !collectionName.startsWith('gmo-chat-test-')) {
      throw new Error('A dedicated test collection is required.');
    }
    chroma = new ChromaClient({
      host: url.hostname,
      port: Number(url.port),
      ssl: false
    });
    const collection = await chroma.createCollection({
      name: collectionName,
      embeddingFunction: null
    });
    collectionCreated = true;
    await collection.add({
      ids: ['synthetic-1', 'synthetic-2', 'synthetic-3', 'synthetic-4'],
      documents: [
        'Synthetic information one.',
        'Synthetic information two.',
        'Synthetic information three.',
        'Synthetic information four.'
      ],
      embeddings: [0.01, 0.02, 0.03, 0.04].map((value) =>
        Array(1536).fill(value)
      ),
      metadatas: Array.from({ length: 4 }, () => ({ source: '/' }))
    });
  });

  test.afterAll(async () => {
    if (collectionCreated && chroma && collectionName)
      await chroma.deleteCollection({ name: collectionName });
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
    await page.getByRole('button', { name: 'Open GrowMeOnline chat' }).click();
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
      expect(modelRequest).toContain('Synthetic information four.');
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
      expect(notifications.rows).toHaveLength(0);
    } finally {
      await database.query(
        `DELETE FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      await database.end();
    }
  });

  test('stores a consented follow-up form in PostgreSQL', async ({ page }) => {
    const email = `chat-form-${randomUUID()}@example.invalid`;
    const url = process.env.CHAT_TEST_DATABASE_URL;
    if (!url) throw new Error('Missing isolated test database URL.');
    const schema = new URL(url).searchParams.get('schema');
    if (!schema || !/^chat_test_[a-z0-9]+$/.test(schema))
      throw new Error('Invalid test schema.');
    const database = new Pool({ connectionString: url });
    try {
      await page.goto('/');
      await page
        .getByRole('button', { name: 'Open GrowMeOnline chat' })
        .click();
      await page.getByRole('checkbox', { name: /privacy notice/i }).check();
      await page.getByRole('button', { name: 'Request a follow-up' }).click();
      await page.getByLabel('Name', { exact: true }).fill('Synthetic visitor');
      await page.getByLabel('Email', { exact: true }).fill(email);
      await page
        .getByLabel('Business name (optional)')
        .fill('Synthetic business');
      await page.getByLabel('How can we help?').fill('Website enquiry');
      await page.getByRole('checkbox', { name: /may contact me/i }).check();
      await page.getByRole('button', { name: 'Send details' }).click();
      await expect(
        page.getByText('Your details were saved for our team to follow up.')
      ).toBeVisible();
      const result = await database.query<{
        name: string;
        interest: string;
        contactConsentAt: Date | null;
      }>(
        `SELECT "name", "interest", "contactConsentAt" FROM "${schema}"."chat_lead" WHERE "email" = $1`,
        [email]
      );
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].name).toBe('Synthetic visitor');
      expect(result.rows[0].interest).toBe('Website enquiry');
      expect(result.rows[0].contactConsentAt).not.toBeNull();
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
