import { createHash } from 'node:crypto';
import type { z } from 'zod';
import {
  CHAT_PRIVACY_NOTICE_VERSION,
  CHAT_LEAD_RETENTION_MS,
  chatLeadDetailsSchema
} from '@/features/chat/lead';
import prisma from '@/lib/prisma';

export function hashConversationToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function saveChatContact(
  token: string,
  contact: { email?: string; phone?: string },
  acceptedAt: Date,
  details: z.infer<typeof chatLeadDetailsSchema> = {},
  contactConsentAt?: Date
) {
  if (!contact.email && !contact.phone) {
    throw new Error('A chat lead must have an email address or phone number.');
  }

  const conversationHash = hashConversationToken(token);
  const now = new Date();
  const cutoff = new Date(now.getTime() - CHAT_LEAD_RETENTION_MS);

  return prisma.$transaction(async (transaction) => {
    await transaction.$executeRaw`
      SELECT pg_advisory_xact_lock(hashtextextended(${conversationHash}, 0))
    `;
    await transaction.chatLead.deleteMany({
      where: { conversationHash, lastActivityAt: { lt: cutoff } }
    });

    return transaction.chatLead.upsert({
      where: { conversationHash },
      create: {
        conversationHash,
        ...contact,
        ...details,
        ...(contactConsentAt ? { contactConsentAt } : {}),
        privacyNoticeVersion: CHAT_PRIVACY_NOTICE_VERSION,
        privacyAcceptedAt: acceptedAt,
        lastActivityAt: now
      },
      update: {
        ...contact,
        ...details,
        ...(contactConsentAt ? { contactConsentAt } : {}),
        lastActivityAt: now
      },
      select: { id: true }
    });
  });
}

export async function updateChatLead(
  token: string,
  details: z.infer<typeof chatLeadDetailsSchema>
) {
  const now = new Date();
  const result = await prisma.chatLead.updateMany({
    where: {
      conversationHash: hashConversationToken(token),
      lastActivityAt: { gte: new Date(now.getTime() - CHAT_LEAD_RETENTION_MS) }
    },
    data: { ...details, lastActivityAt: now }
  });
  return result.count === 1;
}

export async function touchChatLead(token: string) {
  const now = new Date();
  await prisma.chatLead.updateMany({
    where: {
      conversationHash: hashConversationToken(token),
      lastActivityAt: { gte: new Date(now.getTime() - CHAT_LEAD_RETENTION_MS) }
    },
    data: { lastActivityAt: now }
  });
}

export async function deleteExpiredChatLeads(now = new Date()) {
  return prisma.chatLead.deleteMany({
    where: {
      lastActivityAt: { lt: new Date(now.getTime() - CHAT_LEAD_RETENTION_MS) }
    }
  });
}
