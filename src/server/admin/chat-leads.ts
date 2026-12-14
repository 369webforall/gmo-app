import 'server-only';

import prisma from '@/lib/prisma';
import { requireAdmin } from '@/server/authorization';
import { CHAT_LEAD_RETENTION_MS } from '@/features/chat/lead';

export async function listAdminChatLeads(requestedPage: number) {
  await requireAdmin();
  const where = {
    lastActivityAt: { gte: new Date(Date.now() - CHAT_LEAD_RETENTION_MS) }
  };
  const total = await prisma.chatLead.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / 50));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const leads = await prisma.chatLead.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * 50,
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      companyOrBusiness: true,
      visitorType: true,
      interest: true,
      budgetOrScale: true,
      summary: true,
      status: true,
      contactConsentAt: true,
      createdAt: true
    }
  });
  return { leads, total, page, pageCount };
}
