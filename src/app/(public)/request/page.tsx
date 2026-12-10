import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { RequestForm } from './request-form';
import { WaitlistForm } from './waitlist-form';
import { isPilotIntakeEnabled } from '@/lib/pilot-readiness';
import { getPublicSupplier } from '@/server/public-suppliers';

export const metadata: Metadata = {
  title: 'Request a local service provider',
  description:
    'Tell GrowMeOnline what home repair or maintenance help you need in Johannesburg or Pretoria.'
};

type SearchParams = Promise<{
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  supplier?: string;
}>;

export default function RequestPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className='relative isolate min-h-screen overflow-hidden bg-[#f2f7f5] px-5 py-8 text-[#102b2a] sm:px-8 sm:py-12'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-48 right-[-10rem] -z-10 size-[34rem] rounded-full bg-[#d8ece6] opacity-80 blur-3xl'
      />
      <div className='mx-auto w-full max-w-3xl'>
        <header className='mt-8 rounded-[28px] border border-[#d6e7e1] bg-gradient-to-br from-[#e2f1ec] via-white/90 to-[#dcefe9] p-6 shadow-[0_12px_34px_rgba(16,54,49,0.06)] sm:rounded-[32px] sm:p-9'>
          <p className='text-sm font-bold tracking-[0.14em] text-[#135858] uppercase'>
            Home repairs and maintenance
          </p>
          <h1 className='mt-3 text-3xl leading-tight font-bold tracking-[-0.03em] text-balance text-[#102b2a] sm:text-4xl'>
            Tell us what needs doing.
          </h1>
          <p className='mt-4 max-w-2xl text-base leading-7 text-[#526b65]'>
            When requests are open, we review each one before making an
            introduction. This pilot is for non-emergency work in Johannesburg
            and Pretoria.
          </p>
        </header>

        <Suspense
          fallback={
            <div
              aria-busy='true'
              className='mt-5 rounded-[28px] border border-white bg-white p-5 sm:rounded-[32px] sm:p-8'
            >
              <div className='h-6 w-48 animate-pulse rounded-lg bg-[#edf4f1]' />
              <div className='mt-5 space-y-3'>
                <div className='h-12 animate-pulse rounded-xl bg-[#edf4f1]' />
                <div className='h-12 animate-pulse rounded-xl bg-[#edf4f1]' />
                <div className='h-32 animate-pulse rounded-xl bg-[#edf4f1]' />
              </div>
            </div>
          }
        >
          <RequestContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function RequestContent({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const params = await searchParams;
  const targetSupplier = params.supplier
    ? await getPublicSupplier(params.supplier)
    : null;
  const attribution = {
    utmSource: params.utm_source,
    utmMedium: params.utm_medium,
    utmCampaign: params.utm_campaign
  };

  return (
    <>
      <Link
        href={targetSupplier ? `/b/${targetSupplier.slug}` : '/'}
        className='mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#135858] transition-colors hover:text-[#0f4b4b]'
      >
        <span aria-hidden='true'>←</span>
        {targetSupplier
          ? `Back to ${targetSupplier.businessName}`
          : 'GrowMeOnline'}
      </Link>

      <div className='mt-4 rounded-[28px] border border-white bg-white p-5 shadow-[0_14px_38px_rgba(16,54,49,0.08)] sm:rounded-[32px] sm:p-8'>
        {isPilotIntakeEnabled() ? (
          <RequestForm
            submissionKey={randomUUID()}
            attribution={attribution}
            targetSupplier={
              targetSupplier
                ? {
                    id: targetSupplier.id,
                    businessName: targetSupplier.businessName
                  }
                : undefined
            }
          />
        ) : (
          <section aria-live='polite' className='py-6'>
            <p className='text-sm font-bold tracking-wide text-[#135858] uppercase'>
              Controlled pilot
            </p>
            <h2 className='mt-2 text-2xl font-bold tracking-tight text-[#102b2a]'>
              {targetSupplier
                ? `Get notified about ${targetSupplier.businessName}.`
                : 'Enquiry intake is temporarily closed.'}
            </h2>
            <p className='mt-3 leading-7 text-[#627873]'>
              GrowMeOnline is preparing supplier coverage and staffed review
              capacity before accepting live requests. Register below to hear
              when enquiries open.
            </p>
            <WaitlistForm
              targetSupplier={
                targetSupplier
                  ? {
                      id: targetSupplier.id,
                      businessName: targetSupplier.businessName
                    }
                  : null
              }
              attribution={attribution}
            />
            <div className='mt-6 flex flex-wrap gap-3'>
              <Link
                href='/suppliers'
                className='inline-flex h-11 items-center justify-center rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
              >
                Browse suppliers
              </Link>
              <Link
                href='/supplier/join'
                className='inline-flex h-11 items-center justify-center rounded-xl border border-[#b9d1ca] bg-white px-5 text-sm font-semibold text-[#135858] transition-colors hover:bg-[#f5faf9]'
              >
                List your business free
              </Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
