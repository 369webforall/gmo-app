import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  CHAT_COOKIE_NAME,
  isChatEnabled,
  isSameOrigin
} from '@/server/chat-config';
import { CHAT_LEAD_RETENTION_MS } from '@/features/chat/lead';
import { ChatRequestTooLarge, readChatJson } from '@/server/chat-request';
import { createChatSession, verifyChatSession } from '@/server/chat-session';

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
  if (request.headers.get('content-type') !== 'application/json') {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await readChatJson(request, 1024);
  } catch (error) {
    return Response.json(
      { error: 'Invalid request.' },
      {
        status: error instanceof ChatRequestTooLarge ? 413 : 400
      }
    );
  }
  if (
    typeof body !== 'object' ||
    body === null ||
    !('accepted' in body) ||
    body.accepted !== true
  ) {
    return Response.json(
      { error: 'Please accept the chat privacy notice.' },
      { status: 400 }
    );
  }

  const existing = (await cookies()).get(CHAT_COOKIE_NAME)?.value;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    console.error('Chat is unavailable: BETTER_AUTH_SECRET is not configured.');
    return Response.json(
      { error: 'Chat is currently unavailable.' },
      { status: 503 }
    );
  }
  const verified = existing ? verifyChatSession(existing, secret) : null;
  const session = createChatSession(secret, verified ?? undefined);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(CHAT_COOKIE_NAME, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/chat',
    maxAge: CHAT_LEAD_RETENTION_MS / 1000
  });
  return response;
}
