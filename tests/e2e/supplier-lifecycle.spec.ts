import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { expect, test, type Page } from '@playwright/test';
import { Pool } from 'pg';
import sharp from 'sharp';

config({ path: '.env.local' });
config();

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

const supplierEmail = process.env.GMO_E2E_SUPPLIER_EMAIL;
const supplierPassword = process.env.GMO_E2E_SUPPLIER_PASSWORD;
const adminEmail = process.env.GMO_E2E_ADMIN_EMAIL;
const adminPassword = process.env.GMO_E2E_ADMIN_PASSWORD;
const hasTestCredentials = Boolean(
  supplierEmail && supplierPassword && adminEmail && adminPassword
);
const hasAdminTestCredentials = Boolean(adminEmail && adminPassword);
const hasDisposableTestDatabase =
  process.env.GMO_E2E_TEST_DATABASE === 'true' &&
  Boolean(process.env.DATABASE_URL);

test('configured admin can access the admin dashboard', async ({ page }) => {
  test.skip(
    !hasAdminTestCredentials,
    'Configure synthetic admin credentials in local environment variables.'
  );

  await signIn(page, adminEmail!, adminPassword!, true);
  await expect(
    page.getByRole('heading', { name: 'Pilot operations' })
  ).toBeVisible({ timeout: 15_000 });
});

test('admin can archive and restore a supplier as a private draft', async ({
  page
}) => {
  test.setTimeout(120_000);
  test.skip(
    !hasAdminTestCredentials || !hasDisposableTestDatabase,
    'Configure synthetic admin credentials and explicitly enable the disposable E2E database.'
  );

  const suffix = randomUUID();
  const businessName = `Synthetic archive lifecycle ${suffix}`;
  const supplierId = randomUUID();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let fixtureCreated = false;

  try {
    await pool.query(
      `INSERT INTO "supplier" ("id", "businessName", "slug", "phone", "status", "isVerified", "verificationMethod", "verifiedAt", "isIndexable", "updatedAt")
       VALUES ($1, $2, $3, $4, 'APPROVED', true, $5, NOW(), true, NOW())`,
      [
        supplierId,
        businessName,
        `archive-lifecycle-${suffix}`,
        '+27115550111',
        'Synthetic test fixture only'
      ]
    );
    fixtureCreated = true;

    await signIn(page, adminEmail!, adminPassword!, true);
    await page.goto(`/admin/suppliers/${supplierId}`);
    await expect(
      page.getByRole('heading', { name: businessName })
    ).toBeVisible();

    await page
      .getByLabel('Archive reason')
      .fill('Synthetic archive lifecycle test');
    await page.getByRole('button', { name: 'Archive supplier' }).click();
    await expect(page).toHaveURL(/\/admin\/suppliers\?archived=1$/);

    const archivedRow = page
      .getByRole('row')
      .filter({ hasText: businessName });
    await expect(archivedRow.getByText('Archived', { exact: true })).toBeVisible();
    const archivedSupplier = await pool.query(
      `SELECT "deletedAt", "isActive", "isIndexable"
       FROM "supplier" WHERE "id" = $1`,
      [supplierId]
    );
    expect(archivedSupplier.rows[0]).toMatchObject({
      isActive: false,
      isIndexable: false
    });
    expect(archivedSupplier.rows[0]?.deletedAt).not.toBeNull();

    await archivedRow
      .getByLabel('Restore reason')
      .fill('Synthetic restore lifecycle test');
    await archivedRow
      .getByRole('button', { name: 'Restore as private draft' })
      .click();
    await expect(page).toHaveURL(/\/admin\/suppliers$/, { timeout: 30_000 });

    const restoredSupplier = await pool.query(
      `SELECT "deletedAt", "status", "isActive", "isVerified", "isIndexable",
              "isContactNamePublic", "isPhonePublic", "isEmailPublic", "isWebsitePublic"
       FROM "supplier" WHERE "id" = $1`,
      [supplierId]
    );
    expect(restoredSupplier.rows[0]).toEqual({
      deletedAt: null,
      status: 'DRAFT',
      isActive: true,
      isVerified: false,
      isIndexable: false,
      isContactNamePublic: false,
      isPhonePublic: false,
      isEmailPublic: false,
      isWebsitePublic: false
    });

    const auditActions = await pool.query(
      `SELECT "action", "details" FROM "admin_audit_event"
       WHERE "entityType" = 'SUPPLIER' AND "entityId" = $1
       ORDER BY "createdAt" ASC`,
      [supplierId]
    );
    expect(
      auditActions.rows.map((event) => ({
        action: event.action,
        reason: event.details.reason
      }))
    ).toEqual([
      {
        action: 'SUPPLIER_ARCHIVED',
        reason: 'Synthetic archive lifecycle test'
      },
      {
        action: 'SUPPLIER_RESTORED',
        reason: 'Synthetic restore lifecycle test'
      }
    ]);
  } finally {
    try {
      if (fixtureCreated) {
        await pool.query('BEGIN');
        await pool.query(
          'DELETE FROM "supplier_review_event" WHERE "supplierId" = $1',
          [supplierId]
        );
        await pool.query(
          `DELETE FROM "admin_audit_event"
           WHERE "entityType" = 'SUPPLIER' AND "entityId" = $1`,
          [supplierId]
        );
        await pool.query('DELETE FROM "supplier" WHERE "id" = $1', [
          supplierId
        ]);
        await pool.query('COMMIT');
      }
    } finally {
      await pool.end();
    }
  }
});

test('supplier owner and admin complete profile and media acceptance', async ({
  browser
}) => {
  test.skip(
    !hasTestCredentials,
    'Configure synthetic owner/admin credentials in local environment variables.'
  );

  const ownerContext = await browser.newContext();
  const adminContext = await browser.newContext();
  const anonymousContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  const adminPage = await adminContext.newPage();
  const suffix = randomUUID().slice(0, 8);
  const businessName = 'Synthetic supplier acceptance fixture';
  const phone = '+27115550222';
  const email = `lifecycle-${suffix}@example.test`;
  const website = `https://lifecycle-${suffix}.example.test`;
  const ownerRemovalAlt = `Owner removal fixture ${suffix}`;
  const publicMediaAlt = `Approved public image ${suffix}`;
  let detailHref: string | null = null;
  let adminSignedIn = false;
  let supplierSlug: string | null = null;
  let unrelatedMediaFixture:
    | Awaited<ReturnType<typeof createUnrelatedMediaFixture>>
    | null = null;

  try {
    await signIn(ownerPage, supplierEmail!, supplierPassword!, false);
    await signIn(adminPage, adminEmail!, adminPassword!, true);
    adminSignedIn = true;

    await ownerPage.goto('/dashboard/supplier');
    const slugInput = ownerPage.locator('input[name="slug"]');
    const hasSupplier = (await slugInput.count()) > 0;
    if (hasSupplier) {
      const currentBusinessName = await ownerPage
        .locator('input[name="businessName"]')
        .inputValue();
      const statusBadge = await ownerPage
        .locator('div.flex.flex-wrap.gap-2.text-xs > span')
        .first()
        .innerText();
      const currentStatus = statusBadge
        .toUpperCase()
        .replaceAll(' ', '_');

      detailHref = await openAdminSupplier(adminPage, currentBusinessName);
      await prepareSupplierForAcceptance(adminPage, currentStatus);
      await ownerPage.reload();
    }

    const categories = ownerPage.locator('input[name="categoryIds"]');
    const cities = ownerPage.locator('input[name="cityIds"]');
    const categoryCount = await categories.count();
    const cityCount = await cities.count();
    if (categoryCount === 0 || cityCount === 0) {
      throw new Error('Supplier onboarding requires active categories and cities.');
    }

    const primaryCategoryId = await categories.first().getAttribute('value');
    if (!primaryCategoryId) {
      throw new Error('The first active category is missing its identifier.');
    }
    await categories.first().check();
    await ownerPage
      .locator('select[name="primaryCategoryId"]')
      .selectOption(primaryCategoryId);
    await cities.first().check();

    await ownerPage.locator('input[name="businessName"]').fill(businessName);
    await ownerPage
      .locator('input[name="slug"]')
      .fill('e2e-supplier-lifecycle');
    await ownerPage.locator('input[name="contactName"]').fill('Test Contact');
    await ownerPage.locator('input[name="phone"]').fill(phone);
    await ownerPage.locator('input[name="email"]').fill(email);
    await ownerPage.locator('input[name="website"]').fill(website);
    await ownerPage
      .locator('textarea[name="description"]')
      .fill('Synthetic supplier profile used for lifecycle acceptance.');
    await ownerPage.getByRole('button', { name: 'Save draft' }).click();
    await expect(ownerPage.getByText('Draft saved.')).toBeVisible();
    supplierSlug = await ownerPage.locator('input[name="slug"]').inputValue();
    if (!detailHref) {
      detailHref = await openAdminSupplier(adminPage, businessName);
    }

    unrelatedMediaFixture = await createUnrelatedMediaFixture(suffix);
    const unrelatedDeleteStatus = await ownerPage.evaluate(
      async (mediaAssetId) => {
        const response = await fetch(`/api/supplier/media/${mediaAssetId}`, {
          method: 'DELETE'
        });
        return response.status;
      },
      unrelatedMediaFixture.mediaAssetId
    );
    expect(unrelatedDeleteStatus).toBe(404);
    const unrelatedAsset = await unrelatedMediaFixture.prisma.mediaAsset.findUnique({
      where: { id: unrelatedMediaFixture.mediaAssetId },
      select: { status: true }
    });
    expect(unrelatedAsset?.status).toBe('PENDING');

    await ownerPage.goto(`/b/${supplierSlug}`);
    await expect(
      ownerPage.getByRole('heading', { name: businessName })
    ).toHaveCount(0);
    await expect(ownerPage.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow'
    );

    await ownerPage.goto('/dashboard/supplier');
    const ownerRemovalMediaId = await uploadSupplierImage(
      ownerPage,
      'GALLERY',
      ownerRemovalAlt
    );
    const ownerMediaResponse = await ownerPage.request.get(
      new URL(`/api/media/${ownerRemovalMediaId}`, ownerPage.url()).toString()
    );
    expect(ownerMediaResponse.status()).toBe(200);
    expect(ownerMediaResponse.headers()['cache-control']).toBe(
      'private, no-store'
    );
    const anonymousPendingResponse = await anonymousContext.request.get(
      new URL(
        `/api/media/${ownerRemovalMediaId}`,
        ownerPage.url()
      ).toString()
    );
    expect(anonymousPendingResponse.status()).toBe(404);

    await ownerPage.goto('/dashboard/supplier/preview');
    await expect(
      ownerPage.getByText('PRIVATE PREVIEW — NOT INDEXABLE')
    ).toBeVisible();
    await expect(ownerPage.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow'
    );
    await expect(
      ownerPage.getByRole('img', { name: ownerRemovalAlt })
    ).toBeVisible();

    await adminPage.goto(`${detailHref}/preview`);
    await expect(
      adminPage.getByText('PRIVATE ADMIN PREVIEW — NOT INDEXABLE')
    ).toBeVisible();
    await expect(adminPage.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow'
    );
    await expect(
      adminPage.getByRole('img', { name: ownerRemovalAlt })
    ).toBeVisible();
    const adminMediaResponse = await adminPage.request.get(
      new URL(`/api/media/${ownerRemovalMediaId}`, adminPage.url()).toString()
    );
    expect(adminMediaResponse.status()).toBe(200);
    expect(adminMediaResponse.headers()['cache-control']).toBe(
      'private, no-store'
    );

    await ownerPage.goto('/dashboard/supplier');
    await removeOwnerMedia(ownerPage, ownerRemovalAlt);
    const removedOwnerMediaResponse = await ownerPage.request.get(
      new URL(`/api/media/${ownerRemovalMediaId}`, ownerPage.url()).toString()
    );
    expect(removedOwnerMediaResponse.status()).toBe(404);

    await ownerPage.goto('/dashboard/supplier');
    const publicMediaId = await uploadSupplierImage(
      ownerPage,
      'COVER',
      publicMediaAlt
    );

    const preferencesForm = ownerPage
      .locator('form')
      .filter({ has: ownerPage.getByRole('button', { name: 'Save contact preferences' }) });
    for (const field of [
      'isContactNamePublic',
      'isPhonePublic',
      'isEmailPublic',
      'isWebsitePublic'
    ]) {
      const checkbox = preferencesForm.locator(`input[name="${field}"]`);
      if (await checkbox.isChecked()) await checkbox.uncheck();
    }
    await preferencesForm
      .getByRole('button', { name: 'Save contact preferences' })
      .click();

    await ownerPage.getByRole('button', { name: 'Submit for review' }).click();
    await expect(
      ownerPage.getByText('Profile submitted for review.')
    ).toBeVisible();

    detailHref = await openAdminSupplier(adminPage, businessName);
    const changesReason =
      'Please update this synthetic profile before resubmission.';
    await saveAdminReview(
      adminPage,
      'CHANGES_REQUESTED',
      changesReason,
      false,
      false
    );

    await ownerPage.goto('/dashboard/supplier');
    await expect(ownerPage.getByText(changesReason)).toBeVisible();
    await ownerPage
      .locator('textarea[name="description"]')
      .fill('Synthetic changes applied after admin feedback.');
    await ownerPage.getByRole('button', { name: 'Save draft' }).click();
    await expect(ownerPage.getByText('Draft saved.')).toBeVisible();
    await ownerPage.getByRole('button', { name: 'Submit for review' }).click();
    await expect(
      ownerPage.getByText('Profile submitted for review.')
    ).toBeVisible();

    await adminPage.goto(detailHref);
    const adminCategories = adminPage.locator('input[name="categoryIds"]');
    const adminCities = adminPage.locator('input[name="cityIds"]');
    if ((await adminCategories.count()) === 0 || (await adminCities.count()) === 0) {
      throw new Error('Admin review requires active categories and cities.');
    }
    const adminCategoryId = await adminCategories.first().getAttribute('value');
    if (!adminCategoryId) {
      throw new Error('The first active admin category is missing its identifier.');
    }
    await adminCategories.first().check();
    await adminPage
      .locator('select[name="primaryCategoryId"]')
      .selectOption(adminCategoryId);
    await adminCities.first().check();
    await adminPage
      .locator('#reason')
      .fill('Confirm synthetic acceptance services and coverage.');
    await adminPage
      .getByRole('button', { name: 'Save supplier details' })
      .click();
    await expect(adminPage.getByText('Supplier details saved.')).toBeVisible();

    await saveAdminReview(
      adminPage,
      'APPROVED',
      'Approve synthetic lifecycle acceptance fixture.',
      true,
      true
    );

    await ownerPage.goto(`/b/${supplierSlug}`);
    await expect(ownerPage.getByRole('heading', { name: businessName })).toBeVisible();
    await expect(ownerPage.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`/b/${supplierSlug}$`)
    );
    await expect(ownerPage.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow'
    );
    await expect(
      ownerPage.getByRole('img', { name: publicMediaAlt })
    ).toHaveCount(0);
    const pendingPublicMediaResponse = await anonymousContext.request.get(
      new URL(`/api/media/${publicMediaId}`, ownerPage.url()).toString()
    );
    expect(pendingPublicMediaResponse.status()).toBe(404);
    let profileHtml = await ownerPage.content();
    for (const privateValue of ['Test Contact', phone, email, website]) {
      expect(profileHtml).not.toContain(privateValue);
    }

    await ownerPage.goto('/suppliers');
    profileHtml = await ownerPage.content();
    for (const privateValue of ['Test Contact', phone, email, website]) {
      expect(profileHtml).not.toContain(privateValue);
    }

    await ownerPage.goto('/sitemap.xml');
    profileHtml = await ownerPage.content();
    expect(profileHtml).toContain(`/b/${supplierSlug}`);
    for (const privateValue of ['Test Contact', phone, email, website]) {
      expect(profileHtml).not.toContain(privateValue);
    }

    await ownerPage.goto('/dashboard/supplier');
    const approvedPreferences = ownerPage
      .locator('form')
      .filter({ has: ownerPage.getByRole('button', { name: 'Save contact preferences' }) });
    await approvedPreferences.locator('input[name="isPhonePublic"]').check();
    await approvedPreferences.locator('input[name="isWebsitePublic"]').check();
    await approvedPreferences
      .getByRole('button', { name: 'Save contact preferences' })
      .click();
    await expect(
      ownerPage.getByText('Public contact preferences saved.')
    ).toBeVisible();

    await ownerPage.goto(`/b/${supplierSlug}`);
    await expect(
      ownerPage.locator('a[href^="tel:"]')
    ).toHaveAttribute('href', `tel:${phone}`);
    await expect(
      ownerPage.getByRole('link', { name: 'Visit supplier website' })
    ).toHaveAttribute('href', website);
    profileHtml = await ownerPage.content();
    expect(profileHtml).not.toContain('Test Contact');
    expect(profileHtml).not.toContain(email);

    await adminPage.goto(detailHref);
    await reviewSupplierMedia(adminPage, publicMediaId, 'approve');
    await ownerPage.goto(`/b/${supplierSlug}`);
    await expect(
      ownerPage.getByRole('img', { name: publicMediaAlt })
    ).toBeVisible();
    const approvedPublicMediaResponse = await anonymousContext.request.get(
      new URL(`/api/media/${publicMediaId}`, ownerPage.url()).toString()
    );
    expect(approvedPublicMediaResponse.status()).toBe(200);
    expect(approvedPublicMediaResponse.headers()['cache-control']).toContain(
      'public'
    );
    await expect(
      ownerPage.locator('meta[property="og:image"]')
    ).toHaveAttribute('content', new RegExp(`/api/media/${publicMediaId}$`));

    await adminPage.goto(detailHref);
    await reviewSupplierMedia(adminPage, publicMediaId, 'remove');
    const removedPublicMediaResponse = await anonymousContext.request.get(
      new URL(`/api/media/${publicMediaId}`, ownerPage.url()).toString()
    );
    expect(removedPublicMediaResponse.status()).toBe(404);
    await ownerPage.goto(`/b/${supplierSlug}`);
    await expect(
      ownerPage.getByRole('img', { name: publicMediaAlt })
    ).toHaveCount(0);

    await adminPage.goto('/admin/audit');
    const supplierAuditRows = adminPage
      .getByRole('row')
      .filter({ has: adminPage.locator(`a[href="${detailHref}"]`) });
    const mediaAuditRows = supplierAuditRows.filter({
      hasText: 'Supplier media reviewed'
    });
    await expect(mediaAuditRows).toHaveCount(2);
    await expect(mediaAuditRows.filter({ hasText: 'cover: pending' })).toHaveCount(
      1
    );
    await expect(mediaAuditRows.filter({ hasText: 'cover: ready' })).toHaveCount(
      1
    );
  } finally {
    if (unrelatedMediaFixture) {
      await deleteUnrelatedMediaFixture(unrelatedMediaFixture);
    }

    if (supplierSlug) {
      await ownerPage.goto('/dashboard/supplier');
      const preferencesForm = ownerPage
        .locator('form')
        .filter({ has: ownerPage.getByRole('button', { name: 'Save contact preferences' }) });
      if ((await preferencesForm.count()) > 0) {
        for (const field of [
          'isContactNamePublic',
          'isPhonePublic',
          'isEmailPublic',
          'isWebsitePublic'
        ]) {
          const checkbox = preferencesForm.locator(`input[name="${field}"]`);
          if (await checkbox.isChecked()) await checkbox.uncheck();
        }
        await preferencesForm
          .getByRole('button', { name: 'Save contact preferences' })
          .click();
      }
    }

    if (adminSignedIn && detailHref) {
      await cleanupSupplierMedia(adminPage, detailHref);
      await adminPage.goto(detailHref);
      const status = await adminPage.locator('#supplier-status').inputValue();
      if (status === 'APPROVED') {
        await saveAdminReview(
          adminPage,
          'SUSPENDED',
          'Suspend synthetic lifecycle acceptance fixture after the test.',
          false,
          false
        );
      }
    }
    await Promise.all([
      ownerContext.close(),
      adminContext.close(),
      anonymousContext.close()
    ]);
  }
});

async function prepareSupplierForAcceptance(page: Page, status: string) {
  const review = async (nextStatus: string, reason: string) => {
    await saveAdminReview(page, nextStatus, reason, false, false);
    await page.reload();
  };

  if (status === 'APPROVED') {
    await review(
      'SUSPENDED',
      'Reset synthetic acceptance profile before the test.'
    );
    status = 'SUSPENDED';
  }
  if (status === 'SUSPENDED') {
    await review(
      'PENDING_APPROVAL',
      'Return synthetic acceptance profile to review.'
    );
    status = 'PENDING_APPROVAL';
  }
  if (status === 'PENDING_APPROVAL') {
    await review(
      'CHANGES_REQUESTED',
      'Prepare synthetic acceptance profile for editing.'
    );
  }
}

async function signIn(
  page: Page,
  email: string,
  password: string,
  isAdmin: boolean
) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  const expectedUrl = isAdmin ? /\/admin/ : /\/dashboard\/client/;
  const loginError = page.locator('[data-slot="alert"]');
  const outcome = await Promise.race([
    page.waitForURL(expectedUrl, { timeout: 10_000 }).then(() => 'signed-in'),
    loginError
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => 'error')
  ]);
  if (outcome === 'error') {
    const message = (await loginError.innerText()).toLowerCase();
    if (message.includes('verif')) {
      throw new Error('The configured synthetic account is not email-verified.');
    }
    if (message.includes('invalid') || message.includes('password')) {
      throw new Error('The configured synthetic account credentials were rejected.');
    }
    const safeMessage = message
      .replaceAll(email.toLowerCase(), '[redacted email]')
      .replaceAll(password.toLowerCase(), '[redacted password]')
      .replace(/\s+/g, ' ')
      .slice(0, 240);
    throw new Error(
      `Sign-in showed an application error for the synthetic account: ${safeMessage}`
    );
  }
}

async function openAdminSupplier(page: Page, businessName: string) {
  await page.goto('/admin/suppliers');
  const row = page.getByRole('row').filter({ hasText: businessName });
  await expect(row).toBeVisible();
  const href = await row.getByRole('link', { name: 'Manage' }).getAttribute('href');
  if (!href) throw new Error('Supplier detail link is missing.');
  await page.goto(href);
  return href;
}

async function saveAdminReview(
  page: Page,
  status: string,
  reason: string,
  verified: boolean,
  indexable: boolean
) {
  await page.locator('#supplier-status').selectOption(status);
  await page.locator('#supplier-verification').selectOption(String(verified));
  await page.locator('#supplier-indexability').selectOption(String(indexable));
  await page
    .locator('#verification-method')
    .fill(verified ? 'Synthetic fixture acceptance; no real supplier claim.' : '');
  await page.locator('#supplier-review-reason').fill(reason);
  await page.getByRole('button', { name: 'Save review' }).click();
  await expect(page.getByText('Supplier review saved.')).toBeVisible();
}

async function uploadSupplierImage(
  page: Page,
  purpose: 'LOGO' | 'COVER' | 'GALLERY',
  altText: string
) {
  await page.getByLabel('Image type').selectOption(purpose);
  await page.getByLabel('Image description (alt text)').fill(altText);
  const image = await sharp({
    create: {
      width: 128,
      height: 96,
      channels: 3,
      background: { r: 50, g: 120, b: 200 }
    }
  })
    .png()
    .toBuffer();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'synthetic-supplier-image.png',
    mimeType: 'image/png',
    buffer: image
  });
  await page.getByRole('button', { name: 'Upload for review' }).click();
  await expect(
    page.getByText('Image uploaded privately and is waiting for admin review.')
  ).toBeVisible({ timeout: 30_000 });

  const imageElement = page.getByRole('img', { name: altText }).first();
  await expect(imageElement).toBeVisible();
  const src = await imageElement.getAttribute('src');
  const mediaId = src?.match(/\/api\/media\/([0-9a-f-]{36})/i)?.[1];
  if (!mediaId) throw new Error('Uploaded supplier image ID is missing.');
  return mediaId;
}

async function removeOwnerMedia(page: Page, altText: string) {
  const card = page
    .locator('li')
    .filter({ has: page.getByRole('img', { name: altText }) });
  await card.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(card).toContainText('removed');
}

async function reviewSupplierMedia(
  page: Page,
  mediaAssetId: string,
  decision: 'approve' | 'remove'
) {
  const card = page
    .locator('li')
    .filter({
      has: page.locator(
        `input[name="mediaAssetId"][value="${mediaAssetId}"]`
      )
    });
  const buttonName =
    decision === 'approve' ? 'Approve' : 'Remove from public profile';
  await card.getByRole('button', { name: buttonName, exact: true }).click();
  await expect(card).toContainText(
    decision === 'approve'
      ? 'Image approved for public display.'
      : 'Image removed and storage cleanup completed.'
  );
}

async function cleanupSupplierMedia(page: Page, detailHref: string) {
  await page.goto(detailHref);
  const mediaSection = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Supplier media' }) });
  const mediaAssetIds = await mediaSection
    .locator('input[name="mediaAssetId"]')
    .evaluateAll((inputs) =>
      inputs.map((input) => (input as HTMLInputElement).value)
    );

  for (const mediaAssetId of mediaAssetIds) {
    await page.goto(detailHref);
    const card = page
      .locator('li')
      .filter({
        has: page.locator(
          `input[name="mediaAssetId"][value="${mediaAssetId}"]`
        )
      });
    const status = (await card.innerText()).toLowerCase();
    const buttonName = status.includes('pending')
      ? 'Remove'
      : status.includes('ready')
        ? 'Remove from public profile'
        : 'Retry storage cleanup';
    await card.getByRole('button', { name: buttonName, exact: true }).click();
    await expect(
      card.getByText('Image removed and storage cleanup completed.')
    ).toBeVisible();
  }
}

async function createUnrelatedMediaFixture(suffix: string) {
  const { default: prisma } = await import('../../src/lib/prisma');
  const fixture = await prisma.$transaction(async (transaction) => {
    const owner = await transaction.user.create({
      data: {
        name: 'Synthetic unrelated owner',
        email: `e2e-unrelated-owner-${suffix}@example.invalid`,
        emailVerified: true
      },
      select: { id: true }
    });
    const supplier = await transaction.supplier.create({
      data: {
        ownerUserId: owner.id,
        businessName: `Synthetic unrelated media ${suffix}`,
        slug: `test-only-e2e-media-${suffix}`,
        phone: '+27115550000'
      },
      select: { id: true }
    });
    const media = await transaction.mediaAsset.create({
      data: {
        supplierId: supplier.id,
        purpose: 'LOGO',
        status: 'PENDING',
        objectKey: `${supplier.id}/e2e-${suffix}.webp`,
        mimeType: 'image/webp',
        byteSize: 1,
        width: 1,
        height: 1,
        altText: 'Unrelated synthetic image'
      },
      select: { id: true }
    });
    return {
      ownerId: owner.id,
      supplierId: supplier.id,
      mediaAssetId: media.id
    };
  });
  return { ...fixture, prisma };
}

async function deleteUnrelatedMediaFixture(
  fixture: Awaited<ReturnType<typeof createUnrelatedMediaFixture>>
) {
  await fixture.prisma.$transaction(async (transaction) => {
    await transaction.mediaAsset.deleteMany({
      where: { id: fixture.mediaAssetId }
    });
    await transaction.supplier.deleteMany({
      where: { id: fixture.supplierId }
    });
    await transaction.user.deleteMany({
      where: { id: fixture.ownerId }
    });
  });
}
