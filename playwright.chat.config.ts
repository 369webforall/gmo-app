import { defineConfig, devices } from '@playwright/test';

const databaseUrl = process.env.CHAT_TEST_DATABASE_URL;
if (
  !databaseUrl ||
  !['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname) ||
  !/^chat_test_[a-z0-9]+$/.test(
    new URL(databaseUrl).searchParams.get('schema') || ''
  )
) {
  throw new Error(
    'CHAT_TEST_DATABASE_URL must point to a dedicated local chat_test_ schema.'
  );
}

const closedPilot = process.env.CHAT_TEST_CLOSED === 'true';
process.env.CHAT_E2E_ENABLED = 'true';
process.env.DATABASE_URL = databaseUrl;

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: closedPilot ? 'chat-closed.spec.ts' : 'chat.spec.ts',
  outputDir: './test-results/chat',
  workers: 1,
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:31873' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], browserName: 'chromium' }
    }
  ],
  webServer: {
    command: 'npx next start --port 31873',
    url: 'http://127.0.0.1:31873/privacy',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: databaseUrl,
      GMO_CHAT_ENABLED: 'true',
      GMO_CHAT_MAINTENANCE_ENABLED: 'true',
      GMO_PILOT_INTAKE_ENABLED: closedPilot ? 'false' : 'true',
      OPENAI_API_KEY: 'synthetic-only',
      OPENAI_BASE_URL: 'http://127.0.0.1:31874/v1',
      CHAT_N8N_WEBHOOK_URL: 'https://example.invalid/webhook',
      CHAT_N8N_WEBHOOK_SECRET: 'synthetic-only'
    }
  }
});
