import { openai } from '@ai-sdk/openai';
import { createUIMessageStreamResponse, toUIMessageStream } from 'ai';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  CHAT_LEAD_RETENTION_MS,
  extractChatContact
} from '@/features/chat/lead';
import {
  CHAT_COOKIE_NAME,
  isChatEnabled,
  isSameOrigin
} from '@/server/chat-config';
import {
  saveChatContact,
  touchChatLead,
  updateChatLead
} from '@/server/chat-leads';
import { consumePublicSubmissionSlot } from '@/server/enquiry-rate-limit';
import { ChatRequestTooLarge, readChatJson } from '@/server/chat-request';
import { createLeadChatStream } from '@/server/chat-stream';
import { createChatSession, verifyChatSession } from '@/server/chat-session';
import { retrieveCompanyKnowledge } from '@/server/chat-knowledge';

export const maxDuration = 30;

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        parts: z.array(z.unknown()).max(30)
      })
    )
    .min(1)
    .max(40)
});
const textPartSchema = z.object({
  type: z.literal('text'),
  text: z.string().max(2000)
});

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
  if (!process.env.OPENAI_API_KEY) {
    console.error('Chat is unavailable: OPENAI_API_KEY is not configured.');
    return Response.json(
      { error: 'Chat is currently unavailable.' },
      { status: 503 }
    );
  }

  const sessionCookie = (await cookies()).get(CHAT_COOKIE_NAME)?.value;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    console.error('Chat is unavailable: BETTER_AUTH_SECRET is not configured.');
    return Response.json(
      { error: 'Chat is currently unavailable.' },
      { status: 503 }
    );
  }
  const session = sessionCookie && verifyChatSession(sessionCookie, secret);
  if (!session) {
    return Response.json(
      { error: 'Please start a new chat.' },
      { status: 401 }
    );
  }
  const { token, acceptedAt } = session;
  let body: unknown;
  try {
    body = await readChatJson(request, 50_000);
  } catch (error) {
    return Response.json(
      { error: 'Invalid chat request.' },
      {
        status: error instanceof ChatRequestTooLarge ? 413 : 400
      }
    );
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid chat request.' }, { status: 400 });
  }
  const messages = parsed.data.messages
    .map((message) => ({
      role: message.role,
      content: message.parts
        .flatMap((part) => {
          const text = textPartSchema.safeParse(part);
          return text.success ? [text.data.text] : [];
        })
        .join('\n')
    }))
    .filter((message) => message.content.trim());
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'user') {
    return Response.json({ error: 'Invalid chat message.' }, { status: 400 });
  }

  try {
    const allowed = await consumePublicSubmissionSlot('chat', token);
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

    const previous = messages[messages.length - 2];
    const contact = extractChatContact(
      last.content,
      previous?.role === 'assistant' ? previous.content : ''
    );
    if (contact.email || contact.phone) {
      await saveChatContact(token, contact, acceptedAt);
    } else {
      await touchChatLead(token);
    }

    const knowledge = await retrieveCompanyKnowledge(last.content);
    const result = createLeadChatStream(
      openai('gpt-4o-mini'),
      messages,
      (details) => updateChatLead(token, details),
      knowledge
    );
    const response = createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream })
    });
    response.headers.append(
      'Set-Cookie',
      `${CHAT_COOKIE_NAME}=${createChatSession(secret, session)}; HttpOnly; SameSite=Strict; Path=/api/chat; Max-Age=${CHAT_LEAD_RETENTION_MS / 1000}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
    );
    return response;
  } catch (error) {
    console.error('Chat request failed.', {
      kind: error instanceof Error ? error.name : 'unknown'
    });
    return Response.json(
      { error: 'We could not process your message. Please try again.' },
      { status: 500 }
    );
  }
}
