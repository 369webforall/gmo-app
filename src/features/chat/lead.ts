import { z } from 'zod';
import { getPhoneLookupValues } from '@/features/enquiries/phone-normalization';

export const CHAT_PRIVACY_NOTICE_VERSION = 'gmo-chat-v1';
export const CHAT_LEAD_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

export const chatVisitorTypeSchema = z.enum([
  'BUSINESS_CLIENT',
  'SUPPLIER',
  'GENERAL_INQUIRY'
]);

export const chatLeadDetailsSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  companyOrBusiness: z.string().trim().min(1).max(150).optional(),
  visitorType: chatVisitorTypeSchema.optional(),
  interest: z.string().trim().min(1).max(200).optional(),
  budgetOrScale: z.string().trim().min(1).max(150).optional(),
  summary: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .describe('One or two short sentences based only on what the visitor said.')
    .optional()
});

export function extractChatContact(message: string, previousReply = '') {
  const emailCandidate = message.match(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
  )?.[0];
  const email =
    emailCandidate && z.email().max(254).safeParse(emailCandidate).success
      ? emailCandidate.toLowerCase()
      : undefined;
  const withoutEmail = emailCandidate
    ? message.replace(emailCandidate, '')
    : message;
  const phoneCandidate = withoutEmail.match(
    /(?<![\w+])\+?\d[\d ()-]{6,}\d(?!\w)/
  )?.[0];
  const digits = phoneCandidate?.replace(/\D/g, '');
  const looksLikePhone =
    digits &&
    (phoneCandidate?.startsWith('+') ||
      /^0\d{9}$/.test(digits) ||
      /^27\d{9}$/.test(digits) ||
      (/^\s*\+?[\d ()-]+\s*$/.test(withoutEmail) &&
        /\b(phone|mobile|whatsapp|call|tel|contact|number)\b/i.test(
          previousReply
        )) ||
      /\b(phone|mobile|whatsapp|call|tel|contact|number)\b/i.test(
        withoutEmail
      ));
  const phone =
    phoneCandidate &&
    digits &&
    digits.length >= 9 &&
    digits.length <= 15 &&
    looksLikePhone
      ? getPhoneLookupValues(phoneCandidate).canonical
      : undefined;

  return { email, phone };
}
