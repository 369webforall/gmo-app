'use server';

import { z } from 'zod';
import { sendMailjetEmail } from '@/lib/mailjet';
import { consumePublicSubmissionSlot } from '@/server/enquiry-rate-limit';

export type ContactFormState = {
  status: 'idle' | 'success' | 'error';
  message: string;
};

const contactMessageSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40),
  subject: z.enum([
    'General Enquiry',
    'Supplier Support',
    'Customer Question',
    'Billing',
    'Other'
  ]),
  message: z.string().trim().min(10).max(4000)
});

export async function submitContactMessage(
  _previousState: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const honeypot = formData.get('companyWebsite');
  if (typeof honeypot === 'string' && honeypot.trim()) {
    return {
      status: 'error',
      message: 'We could not submit your message. Please try again.'
    };
  }

  const parsed = contactMessageSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    phone: formData.get('phone') ?? '',
    subject: formData.get('subject'),
    message: formData.get('message')
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Please check the required fields and try again.'
    };
  }

  const isAllowed = await consumePublicSubmissionSlot(
    'contact',
    parsed.data.email.toLowerCase()
  );
  if (!isAllowed) {
    return {
      status: 'error',
      message: 'Too many messages were sent from this email. Please try again later.'
    };
  }

  try {
    await sendMailjetEmail({
      to: process.env.CONTACT_EMAIL ?? 'info@growmeonline.co.za',
      replyTo: parsed.data.email,
      subject: `[GrowMeOnline] ${parsed.data.subject}`,
      text: [
        `Name: ${parsed.data.fullName}`,
        `Email: ${parsed.data.email}`,
        `Phone: ${parsed.data.phone || 'Not provided'}`,
        `Subject: ${parsed.data.subject}`,
        '',
        parsed.data.message
      ].join('\n')
    });
  } catch (error) {
    console.error('Contact form email could not be sent.', {
      message: error instanceof Error ? error.message : 'Unknown Mailjet error.'
    });
    return {
      status: 'error',
      message:
        'We could not send your message right now. Please try again or email info@growmeonline.co.za.'
    };
  }

  return {
    status: 'success',
    message: 'Thanks for getting in touch. Our team will reply by email.'
  };
}
