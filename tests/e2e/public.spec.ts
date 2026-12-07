import { expect, test } from '@playwright/test';

test('homepage renders the primary enquiry journey', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/GrowMeOnline/i);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Useful tools for both sides of the marketplace'
    })
  ).toBeVisible();
  await expect(
    page.getByRole('link', {
      name: /How to get more enquiries as a local service provider/
    })
  ).toHaveAttribute(
    'href',
    '/blog/get-more-enquiries-local-service-provider'
  );
  const requestLink = page.getByRole('link', {
    name: 'Check availability'
  });
  await expect(requestLink).toHaveAttribute('href', '/request');
  const signInLink = page.getByRole('link', { name: 'Sign in' });
  await expect(signInLink).toHaveAttribute('href', '/login');
  await expect(
    page.getByRole('link', { name: 'Browse the full directory' })
  ).toHaveAttribute('href', '/suppliers');
  await expect(
    page.getByRole('link', { name: 'List My Business' }).first()
  ).toHaveAttribute('href', '/supplier/join');
  const clientRegistrationLink = page.getByRole('link', {
    name: /Create a client account/
  });
  await expect(clientRegistrationLink).toBeVisible();
  await expect(clientRegistrationLink).toHaveAttribute('href', '/signup');
});

test('homepage navigation stays visible while scrolling', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('main > header');

  await expect(header).toHaveCSS('position', 'sticky');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(header).toBeInViewport();
  expect((await header.boundingBox())?.y).toBe(0);
});

test('blog archive and imported article render locally', async ({ page }) => {
  await page.goto('/blog');

  await expect(
    page.getByRole('heading', { name: 'The GrowMeOnline Blog', level: 1 })
  ).toBeVisible();
  await expect(
    page.getByRole('link', {
      name: /How to get more enquiries as a local service provider/
    })
  ).toHaveAttribute(
    'href',
    '/blog/get-more-enquiries-local-service-provider'
  );

  await page.goto('/blog/get-more-enquiries-local-service-provider');
  await expect(
    page.getByRole('heading', {
      name: 'How to get more enquiries as a local service provider',
      level: 1
    })
  ).toBeVisible();
  await expect(page).toHaveTitle(
    /How to get more enquiries as a local service provider/
  );
  await expect(
    page.getByRole('heading', {
      name: 'Start with the customer’s question',
      level: 2
    })
  ).toBeVisible();
  await expect(
    page.getByText(/More enquiries are not guaranteed by a profile alone/)
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'List My Business' })
  ).toHaveAttribute('href', '/supplier/join');

  await page.goto('/blog?category=FOR_CUSTOMERS');
  await expect(
    page.getByRole('heading', { name: 'How to choose a trustworthy supplier' })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'How to get more enquiries as a local service provider'
    })
  ).toHaveCount(0);

  const sitemapResponse = await page.request.get('/sitemap.xml');
  expect(sitemapResponse.ok()).toBeTruthy();
  await expect(sitemapResponse.text()).resolves.toContain(
    '/blog/get-more-enquiries-local-service-provider'
  );
});

test('suppliers can find the verified registration path', async ({ page }) => {
  await page.goto('/supplier/join');

  await expect(
    page.getByRole('heading', { name: 'Create your supplier profile' })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Create your supplier account' })
  ).toBeVisible();
  await expect(
    page.getByText(
      /profile stays private until it has been reviewed and approved/i
    )
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Create Account' })
  ).toBeVisible();
});

test('client registration explains verification and collects account details', async ({
  page
}) => {
  await page.goto('/signup');

  await expect(
    page.getByRole('heading', { name: 'Create your account' })
  ).toBeVisible();
  await expect(
    page.getByText(/manage your client profile and enquiries/i)
  ).toBeVisible();
  await expect(page.getByLabel('First Name')).toBeVisible();
  await expect(page.getByLabel('Last Name')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Create Account' })
  ).toBeVisible();
});

test('pilot request form remains closed by default', async ({ page }) => {
  await page.goto('/request');
  await expect(
    page.getByRole('heading', { name: 'Enquiry intake is temporarily closed.' })
  ).toBeVisible();
});

test('supplier directory renders safely', async ({ page }) => {
  await page.goto('/suppliers');
  await expect(
    page.getByRole('heading', {
      name: 'Find the right local service provider.'
    })
  ).toBeVisible();
  const supplierCount = page.getByText(/^\d+ verified suppliers?$/);
  await expect(supplierCount).toBeVisible();
  const total = Number((await supplierCount.innerText()).split(' ')[0]);
  const cards = page.locator('article');

  if (total === 0) {
    await expect(
      page.getByRole('heading', {
        name: 'No suppliers match this search yet'
      })
    ).toBeVisible();
    await expect(cards).toHaveCount(0);
    return;
  }

  await expect(cards).toHaveCount(Math.min(total, 12));
  const profileLink = cards.first().getByRole('link');
  await expect(profileLink).toHaveAttribute('href', /^\/b\/[^/]+$/);
  await expect(profileLink).toHaveAccessibleName(/.+/);
});

test('supplier filters show context and can be removed', async ({ page }) => {
  await page.goto('/suppliers');

  const categoryOption = page.getByLabel('Service').locator('option').nth(1);
  const cityOption = page.getByLabel('Area').locator('option').nth(1);
  const category = await categoryOption.getAttribute('value');
  const categoryName = await categoryOption.innerText();
  const city = await cityOption.getAttribute('value');
  const cityName = (await cityOption.innerText()).split(',')[0];

  test.skip(!category || !city, 'No supplier filters are available');

  await page.goto(`/suppliers?category=${category}&city=${city}`);
  await expect(
    page.getByRole('heading', {
      name: `${categoryName} in ${cityName}`,
      level: 2
    })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: `Remove filter ${categoryName}` })
  ).toHaveAttribute('href', `/suppliers?city=${city}`);
  await expect(
    page.getByRole('link', { name: `Remove filter ${cityName}` })
  ).toHaveAttribute('href', `/suppliers?category=${category}`);
  await expect(page.getByRole('link', { name: 'Clear all' })).toHaveAttribute(
    'href',
    '/suppliers'
  );
});

test('supplier directory navigation stays fixed while browsing', async ({
  page
}) => {
  await page.goto('/suppliers');
  const navigation = page.getByRole('navigation', {
    name: 'Supplier directory navigation'
  });
  const filters = page.locator('form[action="/suppliers"]');

  await expect(navigation).toHaveCSS('position', 'fixed');
  await expect(filters).toHaveCSS('position', 'sticky');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(navigation).toBeInViewport();
  expect((await navigation.boundingBox())?.y).toBe(0);
  expect((await filters.boundingBox())?.y).toBe(80);
});

test('protected supplier preview redirects anonymous users', async ({
  page
}) => {
  await page.goto('/dashboard/supplier/preview');
  await expect(page).toHaveURL(/\/login/);
});

test('protected admin preview redirects anonymous users', async ({ page }) => {
  await page.goto('/admin/suppliers/00000000-0000-4000-8000-000000000000/preview');
  await expect(page).toHaveURL(/\/login/);
});

test('anonymous visitors cannot retrieve unknown supplier media', async ({
  request
}) => {
  const response = await request.get(
    '/api/media/00000000-0000-4000-8000-000000000000'
  );
  expect(response.status()).toBe(404);
});
