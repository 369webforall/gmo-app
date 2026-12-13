import type { NextConfig } from 'next';
import { withCache } from '@mrjasonroy/cache-components-cache-handler';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css'
      }
    }
  },
  experimental: {
    authInterrupts: true
  }
};

if (process.env.GMO_CACHE_LAB_ENABLED === 'true') {
  const redisUrl = process.env.REDIS_URL;
  const databaseUrl = process.env.DATABASE_URL;
  if (
    !redisUrl ||
    !URL.canParse(redisUrl) ||
    !['localhost', '127.0.0.1'].includes(new URL(redisUrl).hostname) ||
    !['redis:', 'rediss:'].includes(new URL(redisUrl).protocol) ||
    !/^gmo-lab-[a-z0-9]+:$/.test(process.env.CACHE_KEY_PREFIX ?? '') ||
    ['off', '0', 'false', 'no'].includes(
      process.env.CACHE_REDIS?.toLowerCase() ?? ''
    )
  ) {
    throw new Error('The cache lab requires local Redis and an isolated key prefix.');
  }
  if (
    !databaseUrl ||
    !URL.canParse(databaseUrl) ||
    !['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname) ||
    new URL(databaseUrl).pathname !== '/gmo_synthetic' ||
    !/^scaling_test_[a-z0-9]+$/.test(
      new URL(databaseUrl).searchParams.get('schema') ?? ''
    )
  ) {
    throw new Error('The cache lab requires an isolated local synthetic database.');
  }
  nextConfig.distDir = '.next-cache-lab';
}

export default process.env.GMO_CACHE_LAB_ENABLED === 'true'
  ? withCache(nextConfig, { useCache: 'redis' })
  : nextConfig;
