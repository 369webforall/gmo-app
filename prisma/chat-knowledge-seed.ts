import { config } from 'dotenv';
import { embedMany } from 'ai';
import { openai } from '@ai-sdk/openai';
import { companyKnowledge } from '../src/features/chat/knowledge';
import {
  createChromaClient,
  getChatKnowledgeCollection
} from '../src/server/chat-knowledge';

config({ path: '.env.local' });
config();

async function main() {
  if (!process.env.OPENAI_API_KEY)
    throw new Error('OPENAI_API_KEY is required.');
  const client = createChromaClient();
  const collection = await client.getOrCreateCollection({
    name: getChatKnowledgeCollection(),
    embeddingFunction: null
  });
  const { embeddings } = await embedMany({
    model: openai.embeddingModel('text-embedding-3-small'),
    values: companyKnowledge.map((item) => item.text),
    maxRetries: 0
  });
  await collection.upsert({
    ids: companyKnowledge.map((item) => item.id),
    documents: companyKnowledge.map((item) => item.text),
    metadatas: companyKnowledge.map((item) => ({ source: item.source })),
    embeddings
  });
  const existing = await collection.get();
  const ids = new Set(companyKnowledge.map((item) => item.id));
  const staleIds = existing.ids.filter(
    (id) => id.startsWith('gmo-') && !ids.has(id)
  );
  if (staleIds.length) await collection.delete({ ids: staleIds });
  console.log(
    `Indexed ${companyKnowledge.length} public company knowledge entries.`
  );
}

main().catch((error: unknown) => {
  console.error(
    'Company knowledge indexing failed.',
    error instanceof Error ? error.message : 'Unknown error.'
  );
  process.exitCode = 1;
});
