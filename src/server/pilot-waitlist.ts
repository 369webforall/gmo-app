'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';

export type PilotWaitlistState = {
  status: 'idle' | 'error' | 'success';
  message?: string;
};

const waitlistSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().max(254),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === '' || /^\+?[0-9\s()-]+$/.test(value)),
  categoryId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  targetSupplierId: z.string().uuid().optional(),
  utmSource: z.string().trim().max(100).optional(),
  utmMedium: z.string().trim().max(100).optional(),
  utmCampaign: z.string().trim().max(100).optional(),
  consent: z.literal('accepted'),
  website: z.string().max(0)
});

export async function joinPilotWaitlist(
  _previousState: PilotWaitlistState,
  formData: FormData
): Promise<PilotWaitlistState> {
  const parsed = waitlistSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone') ?? '',
    categoryId: formData.get('categoryId') || undefined,
    cityId: formData.get('cityId') || undefined,
    targetSupplierId: formData.get('targetSupplierId') || undefined,
    utmSource: formData.get('utmSource') || undefined,
    utmMedium: formData.get('utmMedium') || undefined,
    utmCampaign: formData.get('utmCampaign') || undefined,
    consent: formData.get('consent'),
    website: formData.get('website') ?? ''
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Please check your name, contact details, and consent.'
    };
  }

  const data = parsed.data;
  const existing = await prisma.pilotWaitlistEntry.findFirst({
    where: {
      email: data.email.toLowerCase(),
      categoryId: data.categoryId ?? null,
      cityId: data.cityId ?? null,
      targetSupplierId: data.targetSupplierId ?? null
    }
  });

  if (!existing) {
    await prisma.pilotWaitlistEntry.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        phone: data.phone || null,
        categoryId: data.categoryId,
        cityId: data.cityId,
        targetSupplierId: data.targetSupplierId,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        consentAcceptedAt: new Date()
      }
    });
  }

  return {
    status: 'success',
    message: 'You’re on the list. We’ll contact you when pilot enquiries open.'
  };
}
