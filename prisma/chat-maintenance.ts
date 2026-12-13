import { config } from 'dotenv';

config({ path: '.env.local' });
config();

async function main() {
  if (process.env.GMO_CHAT_MAINTENANCE_ENABLED !== 'true') {
    throw new Error(
      'Chat maintenance is disabled; set GMO_CHAT_MAINTENANCE_ENABLED=true for the scheduled job.'
    );
  }

  const { default: prisma } = await import('../src/lib/prisma');
  const { deleteExpiredChatLeads } = await import('../src/server/chat-leads');
  const { deliverChatNotifications } =
    await import('../src/server/chat-notifications');
  try {
    const deleted = await deleteExpiredChatLeads();
    console.log(`Deleted ${deleted.count} expired chat lead(s).`);

    const endpoint = process.env.CHAT_N8N_WEBHOOK_URL;
    const secret = process.env.CHAT_N8N_WEBHOOK_SECRET;
    let validEndpoint = false;
    try {
      validEndpoint = Boolean(
        endpoint && new URL(endpoint).protocol === 'https:'
      );
    } catch {
      validEndpoint = false;
    }
    if (!endpoint || !secret || !validEndpoint) {
      throw new Error(
        'An HTTPS CHAT_N8N_WEBHOOK_URL and CHAT_N8N_WEBHOOK_SECRET are required.'
      );
    }

    const delivered = await deliverChatNotifications(endpoint, secret);
    console.log(`Delivered ${delivered} chat lead notification(s).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    'Chat maintenance failed.',
    error instanceof Error ? error.message : 'Unknown error.'
  );
  process.exitCode = 1;
});
