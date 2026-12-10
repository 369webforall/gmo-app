'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import {
  PILOT_CATEGORIES,
  PILOT_CITIES
} from '@/features/enquiries/pilot-catalog';
import {
  joinPilotWaitlist,
  type PilotWaitlistState
} from '@/server/pilot-waitlist';

const initialState: PilotWaitlistState = { status: 'idle' };

export function WaitlistForm({
  targetSupplier,
  attribution
}: {
  targetSupplier?: { id: string; businessName: string } | null;
  attribution: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
}) {
  const [state, formAction, pending] = useActionState(
    joinPilotWaitlist,
    initialState
  );

  if (state.status === 'success') {
    return (
      <section aria-live='polite' className='rounded-2xl border border-[#cfe3dc] bg-[#eef7f3] p-5'>
        <p className='text-sm font-bold text-[#187348]'>You’re registered</p>
        <h3 className='mt-2 text-xl font-bold text-[#102b2a]'>
          We’ll let you know when it opens.
        </h3>
        <p className='mt-2 text-sm leading-6 text-[#526b65]'>{state.message}</p>
      </section>
    );
  }

  return (
    <form action={formAction} className='mt-5 grid gap-4'>
      {targetSupplier && (
        <input type='hidden' name='targetSupplierId' value={targetSupplier.id} />
      )}
      {attribution.utmSource && (
        <input type='hidden' name='utmSource' value={attribution.utmSource} />
      )}
      {attribution.utmMedium && (
        <input type='hidden' name='utmMedium' value={attribution.utmMedium} />
      )}
      {attribution.utmCampaign && (
        <input type='hidden' name='utmCampaign' value={attribution.utmCampaign} />
      )}
      <div
        aria-hidden='true'
        className='absolute -left-[10000px] size-px overflow-hidden'
      >
        <label htmlFor='waitlist-website'>Leave this field empty</label>
        <input id='waitlist-website' name='website' tabIndex={-1} autoComplete='off' />
      </div>

      {state.message && (
        <p aria-live='polite' className='rounded-xl border border-[#e7b9b9] bg-[#fff7f7] px-4 py-3 text-sm text-[#8a2d2d]'>
          {state.message}
        </p>
      )}

      <div className='grid gap-4 sm:grid-cols-2'>
        <label htmlFor='waitlist-name' className='text-sm font-semibold text-[#254744]'>
          Name
          <Input
            id='waitlist-name'
            name='name'
            required
            autoComplete='name'
            placeholder='Your name'
            className='mt-2 h-11 rounded-xl border border-[#dce7e3] bg-white px-3'
          />
        </label>
        <label htmlFor='waitlist-email' className='text-sm font-semibold text-[#254744]'>
          Email
          <Input
            id='waitlist-email'
            name='email'
            type='email'
            required
            autoComplete='email'
            placeholder='you@example.com'
            className='mt-2 h-11 rounded-xl border border-[#dce7e3] bg-white px-3'
          />
        </label>
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        <label className='text-sm font-semibold text-[#254744]'>
          Service
          <select
            name='categoryId'
            className='mt-2 h-11 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37]'
          >
            <option value=''>Any service</option>
            {PILOT_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className='text-sm font-semibold text-[#254744]'>
          Area
          <select
            name='cityId'
            className='mt-2 h-11 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37]'
          >
            <option value=''>Any area</option>
            {PILOT_CITIES.map((city) => (
              <option key={city.id} value={city.id}>{city.name}</option>
            ))}
          </select>
        </label>
      </div>

      <label htmlFor='waitlist-phone' className='text-sm font-semibold text-[#254744]'>
        WhatsApp or phone <span className='font-normal text-[#71837f]'>(optional)</span>
        <Input
          id='waitlist-phone'
          name='phone'
          type='tel'
          autoComplete='tel'
          placeholder='+27'
          className='mt-2 h-11 rounded-xl border border-[#dce7e3] bg-white px-3'
        />
      </label>

      <label className='flex items-start gap-3 text-sm leading-6 text-[#526b65]'>
        <input
          type='checkbox'
          name='consent'
          value='accepted'
          required
          className='mt-1 size-4 accent-[#135858]'
        />
        <span>I agree to be contacted about GrowMeOnline pilot availability.</span>
      </label>

      <Button type='submit' disabled={pending} className='h-11 rounded-xl bg-[#135858] hover:bg-[#0f4b4b]'>
        {pending ? <><Spinner /> Joining…</> : 'Notify me when it opens'}
      </Button>
    </form>
  );
}
