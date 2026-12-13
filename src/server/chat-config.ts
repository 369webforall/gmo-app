import { isPilotIntakeEnabled } from '@/lib/pilot-readiness';

export const CHAT_COOKIE_NAME = 'gmo_chat_session';

export function isChatEnabled() {
  if (process.env.GMO_CHAT_ENABLED !== 'true' || !isPilotIntakeEnabled()) {
    return false;
  }
  let validWebhook = false;
  try {
    validWebhook =
      !!process.env.CHAT_N8N_WEBHOOK_URL &&
      new URL(process.env.CHAT_N8N_WEBHOOK_URL).protocol === 'https:';
  } catch {
    validWebhook = false;
  }
  const configured =
    !!process.env.OPENAI_API_KEY &&
    !!process.env.CHAT_N8N_WEBHOOK_SECRET &&
    process.env.GMO_CHAT_MAINTENANCE_ENABLED === 'true' &&
    validWebhook;
  if (!configured) {
    console.error(
      'Chat is enabled but its provider or maintenance configuration is incomplete.'
    );
  }
  return configured;
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;

  try {
    const url = new URL(origin);
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      url.host === host
    );
  } catch {
    return false;
  }
}
