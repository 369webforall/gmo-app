import {
  closeCache,
  createRemoteCacheHandler
} from '@mrjasonroy/cache-components-cache-handler';

const [action, key, tag] = process.argv.slice(2);
const handler = createRemoteCacheHandler({
  buildId: 'synthetic-cache-lab',
  memoryFallback: false
});

try {
  let result;
  if (action === 'set') {
    const timestamp = Date.now();
    await handler.set(
      key,
      Promise.resolve({
        value: new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('synthetic-value'));
            controller.close();
          }
        }),
        tags: tag ? [tag] : [],
        stale: 120,
        timestamp,
        expire: 120,
        revalidate: 120
      })
    );
    result = timestamp;
  } else if (action === 'get') {
    const entry = await handler.get(key, []);
    result = entry ? await new Response(entry.value).text() : null;
  } else if (action === 'invalidate') {
    await handler.updateTags([tag]);
    result = true;
  } else if (action === 'expiration') {
    await handler.refreshTags();
    result = await handler.getExpiration([tag]);
  } else {
    throw new Error('Unknown cache lab probe action.');
  }
  console.log(`RESULT ${JSON.stringify(result)}`);
} finally {
  await closeCache();
}
