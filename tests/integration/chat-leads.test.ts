import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';

test(
  'synthetic chat lead capture is isolated, progressive, and expires',
  {
    skip: !process.env.CHAT_TEST_DATABASE_URL
  },
  async () => {
    const url = process.env.DATABASE_URL;
    assert.ok(
      url && url === process.env.CHAT_TEST_DATABASE_URL,
      'Set CHAT_TEST_DATABASE_URL to the isolated DATABASE_URL.'
    );
    assert.ok(
      ['localhost', '127.0.0.1'].includes(new URL(url).hostname),
      'Chat tests require a local test database.'
    );
    assert.match(
      new URL(url).searchParams.get('schema') || '',
      /^chat_test_[a-z0-9]+$/,
      'Chat tests require a dedicated chat_test_ schema.'
    );

    const { default: prisma } = await import('../../src/lib/prisma');
    const {
      saveChatContact,
      updateChatLead,
      hashConversationToken,
      deleteExpiredChatLeads
    } = await import('../../src/server/chat-leads');
    const token = randomBytes(32).toString('base64url');
    const hash = hashConversationToken(token);
    const acceptedAt = new Date('2026-01-01T00:00:00Z');
    try {
      const [first, second] = await Promise.all([
        saveChatContact(
          token,
          { email: 'synthetic@example.invalid' },
          acceptedAt
        ),
        saveChatContact(
          token,
          { phone: '+27820000001' },
          acceptedAt,
          { name: 'Test visitor', interest: 'Website help' },
          acceptedAt
        )
      ]);
      assert.equal(first.id, second.id);
      assert.equal(
        await updateChatLead(token, {
          visitorType: 'SUPPLIER',
          interest: 'Supplier onboarding'
        }),
        true
      );
      const saved = await prisma.chatLead.findUniqueOrThrow({
        where: { conversationHash: hash },
        include: { notifications: true }
      });
      assert.equal(saved.email, 'synthetic@example.invalid');
      assert.equal(saved.phone, '+27820000001');
      assert.equal(saved.visitorType, 'SUPPLIER');
      assert.equal(
        saved.privacyAcceptedAt.toISOString(),
        acceptedAt.toISOString()
      );
      assert.equal(saved.notifications.length, 0);
      assert.equal(saved.name, 'Test visitor');
      assert.equal(
        saved.contactConsentAt?.toISOString(),
        acceptedAt.toISOString()
      );
      assert.equal(
        await updateChatLead(randomBytes(32).toString('base64url'), {
          name: 'Wrong visitor'
        }),
        false
      );

      await prisma.chatLead.update({
        where: { id: saved.id },
        data: { lastActivityAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) }
      });
      await deleteExpiredChatLeads();
      assert.notEqual(
        await prisma.chatLead.findUnique({ where: { id: saved.id } }),
        null
      );
      await prisma.chatLead.update({
        where: { id: saved.id },
        data: { lastActivityAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) }
      });
      await deleteExpiredChatLeads();
      assert.equal(
        await prisma.chatLead.findUnique({ where: { id: saved.id } }),
        null
      );
      assert.equal(
        await prisma.chatLeadNotification.count({
          where: { leadId: saved.id }
        }),
        0
      );
    } finally {
      await prisma.chatLead.deleteMany({ where: { conversationHash: hash } });
      await prisma.$disconnect();
    }
  }
);
