import { ChromaClient } from 'chromadb';
import { embed } from 'ai';
import { openai } from '@ai-sdk/openai';

export function getChatKnowledgeCollection() {
  return process.env.CHAT_KNOWLEDGE_COLLECTION || 'growmeonline-company-v1';
}

export function getChromaUrl() {
  const rawUrl = process.env.CHROMA_URL;
  if (!rawUrl) throw new Error('CHROMA_URL is not configured.');
  const url = new URL(rawUrl);
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' &&
      !(
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname)
      ))
  ) {
    throw new Error(
      'CHROMA_URL must be an HTTPS origin or a local HTTP origin.'
    );
  }
  return url;
}

export function createChromaClient() {
  const url = getChromaUrl();
  return new ChromaClient({
    host: url.hostname,
    port: url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80,
    ssl: url.protocol === 'https:',
    ...(process.env.CHROMA_AUTH_TOKEN
      ? {
          headers: { Authorization: `Bearer ${process.env.CHROMA_AUTH_TOKEN}` }
        }
      : {})
  });
}

export async function retrieveCompanyKnowledge(query: string) {
  const client = createChromaClient();
  const collection = await client.getCollection({
    name: getChatKnowledgeCollection()
  });
  const { embedding } = await embed({
    model: openai.embeddingModel('text-embedding-3-small'),
    value: query,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(10000)
  });
  const result = await collection.query({
    queryEmbeddings: [embedding],
    nResults: 5,
    include: ['documents', 'metadatas']
  });
  return (result.documents[0] || [])
    .map((text, index) => {
      const source = result.metadatas[0]?.[index]?.source;
      return text && typeof source === 'string' ? { text, source } : null;
    })
    .filter((item): item is { text: string; source: string } => item !== null);
}
