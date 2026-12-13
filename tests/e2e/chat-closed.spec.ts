import { expect, test } from '@playwright/test';

test.skip(
  process.env.CHAT_E2E_ENABLED !== 'true',
  'Use the isolated chat Playwright configuration.'
);

test('renders closed pilot messaging without hydration errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByText('Enquiry intake is currently closed')).toBeVisible();
  await expect(page.getByText('Send an enquiry when you are ready')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('hides chat and rejects sessions when pilot intake is closed', async ({
  page,
  request
}) => {
  await page.goto('/privacy');
  await expect(
    page.getByRole('button', { name: 'Open GrowMeOnline chat' })
  ).toHaveCount(0);
  const response = await request.post('/api/chat/session', {
    headers: { Origin: 'http://127.0.0.1:31873' },
    data: { accepted: true }
  });
  expect(response.status()).toBe(503);
});
