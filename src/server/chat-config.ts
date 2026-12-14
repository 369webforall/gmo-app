import { isPilotIntakeEnabled } from '@/lib/pilot-readiness';
import { getChromaUrl } from '@/server/chat-knowledge';

export const CHAT_COOKIE_NAME = 'gmo_chat_session';

export function isChatEnabled() {
  if (process.env.GMO_CHAT_ENABLED !== 'true' || !isPilotIntakeEnabled()) {
    return false;
  }
  let validChroma = false;
  try {
    getChromaUrl();
    validChroma = true;
  } catch {
    validChroma = false;
  }
  const configured =
    !!process.env.OPENAI_API_KEY &&
    process.env.GMO_CHAT_MAINTENANCE_ENABLED === 'true' &&
    validChroma;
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
