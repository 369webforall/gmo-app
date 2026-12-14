import { cookies } from 'next/headers';
import { chatLeadFormSchema } from '@/features/chat/lead';
import { getPhoneLookupValues } from '@/features/enquiries/phone-normalization';
import {
  CHAT_COOKIE_NAME,
  isChatEnabled,
  isSameOrigin
} from '@/server/chat-config';
import { saveChatContact } from '@/server/chat-leads';
import { ChatRequestTooLarge, readChatJson } from '@/server/chat-request';
import { verifyChatSession } from '@/server/chat-session';
import { consumePublicSubmissionSlot } from '@/server/enquiry-rate-limit';

export async function POST(request: Request) {
  if (!isChatEnabled()) {
    return Response.json(
      { error: 'Chat is currently unavailable.' },
      { status: 503 }
    );
  }
  if (!isSameOrigin(request)) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const secret = process.env.BETTER_AUTH_SECRET;
  const cookie = (await cookies()).get(CHAT_COOKIE_NAME)?.value;
  if (!secret) {
    console.error('Chat is unavailable: BETTER_AUTH_SECRET is not configured.');
    return Response.json(
      { error: 'Chat is currently unavailable.' },
      { status: 503 }
    );
  }
  const session = cookie && verifyChatSession(cookie, secret);
  if (!session) {
    return Response.json(
      { error: 'Please start a new chat.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await readChatJson(request, 4096);
  } catch (error) {
    return Response.json(
      { error: 'Invalid lead request.' },
      { status: error instanceof ChatRequestTooLarge ? 413 : 400 }
    );
  }
  const parsed = chatLeadFormSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error:
          'Please provide your name, enquiry and a valid email or phone number.'
      },
      { status: 400 }
    );
  }
  const { name, email, phone, companyOrBusiness, interest } = parsed.data;
  try {
    const allowed = await consumePublicSubmissionSlot('chat', session.token);
    const withinBudget = await consumePublicSubmissionSlot(
      'chat-global',
      'all'
    );
    if (!allowed || !withinBudget) {
      return Response.json(
        { error: 'Chat is busy. Please try again later.' },
        { status: 429 }
      );
    }
    await saveChatContact(
      session.token,
      {
        ...(email ? { email: email.toLowerCase() } : {}),
        ...(phone ? { phone: getPhoneLookupValues(phone).canonical } : {})
      },
      session.acceptedAt,
      { name, ...(companyOrBusiness ? { companyOrBusiness } : {}), interest },
      new Date()
    );
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Chat lead submission failed.', {
      kind: error instanceof Error ? error.name : 'unknown'
    });
    return Response.json(
      { error: 'We could not save your details. Please try again.' },
      { status: 500 }
    );
  }
}
