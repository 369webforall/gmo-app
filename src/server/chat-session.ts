import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  CHAT_LEAD_RETENTION_MS,
  CHAT_PRIVACY_NOTICE_VERSION
} from '@/features/chat/lead';

function signature(
  token: string,
  acceptedAt: string,
  expiresAt: string,
  secret: string
) {
  return createHmac('sha256', secret)
    .update(
      `${CHAT_PRIVACY_NOTICE_VERSION}:${token}:${acceptedAt}:${expiresAt}`
    )
    .digest('base64url');
}

export function createChatSession(
  secret: string,
  existing?: { token: string; acceptedAt: Date }
) {
  const token = existing?.token ?? randomBytes(32).toString('base64url');
  const acceptedAt = (existing?.acceptedAt.getTime() ?? Date.now()).toString();
  const expiresAt = (Date.now() + CHAT_LEAD_RETENTION_MS).toString();
  return `${token}.${acceptedAt}.${expiresAt}.${signature(token, acceptedAt, expiresAt, secret)}`;
}

export function verifyChatSession(value: string, secret: string) {
  const [token, timestamp, expiry, received, ...extra] = value.split('.');
  if (
    extra.length ||
    !/^[A-Za-z0-9_-]{43}$/.test(token || '') ||
    !/^\d{13}$/.test(timestamp || '') ||
    !/^\d{13}$/.test(expiry || '') ||
    !/^[A-Za-z0-9_-]{43}$/.test(received || '')
  ) {
    return null;
  }
  const acceptedAt = new Date(Number(timestamp));
  if (
    !Number.isFinite(acceptedAt.getTime()) ||
    acceptedAt.getTime() > Date.now() ||
    Number(expiry) <= Date.now()
  ) {
    return null;
  }
  const expected = signature(token, timestamp, expiry, secret);
  if (!timingSafeEqual(Buffer.from(received), Buffer.from(expected)))
    return null;
  return { token, acceptedAt };
}
