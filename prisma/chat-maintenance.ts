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
  try {
    const deleted = await deleteExpiredChatLeads();
    console.log(`Deleted ${deleted.count} expired chat lead(s).`);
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
