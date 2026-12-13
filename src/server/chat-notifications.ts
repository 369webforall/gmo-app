import prisma from '@/lib/prisma';
import { getDatabaseSchema } from '@/lib/database-schema';

export async function deliverChatNotifications(
  endpoint: string,
  secret: string,
  send: typeof fetch = fetch
) {
  let delivered = 0;
  for (let i = 0; i < 25; i++) {
    const result = await prisma.$transaction(
      async (transaction) => {
        const schema = getDatabaseSchema();
        if (schema) {
          // Prisma's adapter schema does not qualify raw SQL identifiers.
          await transaction.$queryRaw`
            SELECT set_config('search_path', quote_ident(${schema}), true)
          `;
        }
        const pending = await transaction.$queryRaw<
          { id: string; leadId: string; attempts: number }[]
        >`
          SELECT "id", "leadId", "attempts"
          FROM "chat_lead_notification"
          WHERE "deliveredAt" IS NULL AND "availableAt" <= NOW()
          ORDER BY "createdAt"
          FOR UPDATE SKIP LOCKED
          LIMIT 1
        `;
        const event = pending[0];
        if (!event) return 'empty' as const;
        let response: Response;
        try {
          response = await send(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${secret}`,
              'Idempotency-Key': event.id
            },
            body: JSON.stringify({
              event: 'chat_lead.created',
              eventId: event.id,
              leadId: event.leadId
            }),
            signal: AbortSignal.timeout(8000),
            redirect: 'error'
          });
        } catch (error) {
          console.error('Chat webhook request failed.', {
            kind: error instanceof Error ? error.name : 'unknown'
          });
          response = new Response(null, { status: 503 });
        }
        if (!response.ok) {
          console.error('Chat webhook returned an unsuccessful status.', {
            status: response.status
          });
          await transaction.chatLeadNotification.update({
            where: { id: event.id },
            data: {
              attempts: { increment: 1 },
              availableAt: new Date(
                Date.now() +
                  Math.min(60, 2 ** Math.min(event.attempts, 6)) * 60_000
              )
            }
          });
          return 'failed' as const;
        }
        await transaction.chatLeadNotification.update({
          where: { id: event.id },
          data: { attempts: { increment: 1 }, deliveredAt: new Date() }
        });
        return 'delivered' as const;
      },
      { timeout: 15_000 }
    );
    if (result === 'empty') break;
    if (result === 'failed') {
      throw new Error(
        'Chat lead webhook delivery failed; it is queued for retry.'
      );
    }
    delivered++;
  }
  return delivered;
}
