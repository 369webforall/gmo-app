import { Suspense } from 'react';
import { connection } from 'next/server';
import { LeadChatWidget } from '@/components/landing/lead-chat-widget';
import { WHATSAPP_URL } from '@/lib/constants';
import { isChatEnabled } from '@/server/chat-config';

export default function SiteLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <section>
      {children}
      <Suspense fallback={null}>
        <ChatSlot />
      </Suspense>
    </section>
  );
}

async function ChatSlot() {
  await connection();
  return isChatEnabled() ? <LeadChatWidget whatsappUrl={WHATSAPP_URL} /> : null;
}
