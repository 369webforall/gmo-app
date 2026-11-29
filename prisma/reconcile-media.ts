import { config } from 'dotenv';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getDatabaseSchema } from '../src/lib/database-schema';

config({ path: '.env.local' });
config();

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: process.env.DATABASE_URL },
    { schema: getDatabaseSchema() }
  )
});

function getReconciliationStorageConfig() {
  const endpoint = process.env.BUNNY_STORAGE_HTTP_ENDPOINT?.replace(/\/+$/, '');
  const password = process.env.BUNNY_STORAGE_PASSWORD;
  const prefix = process.env.BUNNY_STORAGE_SUPPLIERS_PREFIX;

  if (!endpoint || !password || !prefix) {
    throw new Error(
      'Bunny Storage endpoint, password, and suppliers prefix must be configured.'
    );
  }

  let parsedEndpoint: URL;
  try {
    parsedEndpoint = new URL(endpoint);
  } catch {
    throw new Error('Bunny Storage endpoint is invalid.');
  }
  if (
    parsedEndpoint.protocol !== 'https:' ||
    parsedEndpoint.username ||
    parsedEndpoint.password ||
    parsedEndpoint.search ||
    parsedEndpoint.hash ||
    !/^[a-zA-Z0-9_-]+$/.test(prefix)
  ) {
    throw new Error('Bunny Storage reconciliation configuration is invalid.');
  }

  return { endpoint, password, prefix };
}

async function deleteReconciliationObject(objectKey: string) {
  if (
    !/^[a-zA-Z0-9/_-]+$/.test(objectKey) ||
    objectKey.includes('..') ||
    objectKey.startsWith('/')
  ) {
    throw new Error('Bunny Storage object key is invalid.');
  }

  const { endpoint, password, prefix } = getReconciliationStorageConfig();
  const path = [prefix, ...objectKey.split('/')].map(encodeURIComponent).join('/');
  let response: Response;
  try {
    response = await fetch(`${endpoint}/${path}`, {
      method: 'DELETE',
      headers: { AccessKey: password },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000)
    });
  } catch {
    throw new Error('Bunny Storage could not be reached.');
  }
  if (!response.ok && response.status !== 404) {
    throw new Error(
      `Bunny Storage could not delete the image (HTTP ${response.status}).`
    );
  }
}

async function main() {
  if (
    process.env.GMO_MEDIA_RECONCILIATION_ENABLED !== 'true' ||
    process.env.BUNNY_MEDIA_UPLOADS_ENABLED !== 'true'
  ) {
    throw new Error(
      'Set GMO_MEDIA_RECONCILIATION_ENABLED=true and BUNNY_MEDIA_UPLOADS_ENABLED=true to run reconciliation.'
    );
  }

  const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const candidates = await prisma.mediaAsset.findMany({
    where: {
      OR: [
        { status: 'REMOVED' },
        { status: 'FAILED' },
        { status: 'PENDING', createdAt: { lt: staleBefore } }
      ]
    },
    select: { id: true, objectKey: true, status: true },
    orderBy: { createdAt: 'asc' },
    take: 100
  });

  let cleaned = 0;
  let failed = 0;

  for (const asset of candidates) {
    try {
      await deleteReconciliationObject(asset.objectKey);
      await prisma.mediaAsset.update({
        where: { id: asset.id },
        data: { status: 'REMOVED' }
      });
      cleaned += 1;
      console.log(`Reconciled media asset ${asset.id}: storage deleted.`);
    } catch (error) {
      failed += 1;
      if (asset.status === 'PENDING') {
        await prisma.mediaAsset.update({
          where: { id: asset.id },
          data: { status: 'FAILED' }
        });
      }
      console.error(
        `Media reconciliation failed for ${asset.id}: ${
          error instanceof Error ? error.message : 'Unknown storage error'
        }`
      );
    }
  }

  console.log(
    `Media reconciliation complete: ${cleaned} cleaned, ${failed} failed, ${candidates.length - cleaned - failed} unchanged.`
  );
}

main()
  .catch((error: unknown) => {
    console.error('Media reconciliation failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
