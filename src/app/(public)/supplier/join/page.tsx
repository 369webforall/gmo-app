import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SignupForm } from '@/app/(auth)/signup/signup-form';
import { RedirectIfAuthenticated } from '@/components/shared/redirect-if-authenticated';

export const metadata: Metadata = {
  title: 'List your business',
  description:
    'Create a supplier account, submit your business profile for review, and get a public GrowMeOnline page after approval.'
};

export default function SupplierJoinPage() {
  return (
    <main className='relative isolate min-h-screen overflow-hidden bg-[#f2f7f5] px-5 py-7 text-[#102b2a] sm:px-8 sm:py-10'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-48 right-[-10rem] -z-10 size-[34rem] rounded-full bg-[#d8ece6] opacity-80 blur-3xl'
      />
      <div className='mx-auto max-w-6xl'>
        <Link
          href='/'
          className='text-xl font-bold tracking-tight text-[#183b37] transition-colors hover:text-[#135858]'
        >
          GrowMe<span className='text-primary'>Online</span>
        </Link>

        <div className='mt-8 grid items-start gap-5 lg:grid-cols-2 lg:gap-8'>
          <section className='relative overflow-hidden rounded-[30px] border border-[#d6e7e1] bg-gradient-to-br from-[#e2f1ec] via-white/90 to-[#dcefe9] p-6 shadow-[0_12px_34px_rgba(16,54,49,0.06)] sm:rounded-[32px] sm:p-9'>
            <div
              aria-hidden='true'
              className='absolute -top-20 -right-12 size-56 rounded-full bg-[#cce5dc]/70 blur-3xl'
            />
            <div className='relative'>
              <p className='text-sm font-bold tracking-[0.14em] text-[#135858] uppercase'>
                For local service providers
              </p>
              <h1 className='mt-3 text-3xl font-bold tracking-[-0.03em] text-[#102b2a] sm:text-4xl'>
              Create your supplier profile
              </h1>
              <p className='mt-4 max-w-xl leading-7 text-[#526b65]'>
                Register your business, choose the services and areas you cover,
                then submit your profile for review.
              </p>
              <p className='mt-4 rounded-xl border border-[#cfe0da] bg-white/70 px-4 py-3 text-sm leading-6 text-[#526b65]'>
                Before submitting, prepare your business name, services, service
                areas, contact details, and 1 to 6 photos. Profiles are reviewed
                in the order received.
              </p>
              <div className='mt-4 grid grid-cols-3 gap-2'>
                {[
                  ['R0', 'To list'],
                  ['5 leads', 'Free'],
                  ['0%', 'Commission']
                ].map(([value, label]) => (
                  <div key={label} className='rounded-xl border border-white/90 bg-white/80 px-3 py-3 text-center'>
                    <p className='text-lg font-bold text-[#135858]'>{value}</p>
                    <p className='mt-0.5 text-xs text-[#627873]'>{label}</p>
                  </div>
                ))}
              </div>

              <ol className='mt-7 space-y-3'>
                <li className='rounded-2xl border border-white/90 bg-white/80 p-4'>
                  <h2 className='font-semibold text-[#183b37]'>
                    1. Create and verify your account
                  </h2>
                  <p className='mt-1 text-sm leading-6 text-[#627873]'>
                    We use your account to keep your supplier profile under
                    your control.
                  </p>
                </li>
                <li className='rounded-2xl border border-white/90 bg-white/80 p-4'>
                  <h2 className='font-semibold text-[#183b37]'>
                    2. Add your business details
                  </h2>
                  <p className='mt-1 text-sm leading-6 text-[#627873]'>
                    Provide your business name, services, service areas, and
                    contact details.
                  </p>
                </li>
                <li className='rounded-2xl border border-white/90 bg-white/80 p-4'>
                  <h2 className='font-semibold text-[#183b37]'>
                    3. Submit for review
                  </h2>
                  <p className='mt-1 text-sm leading-6 text-[#627873]'>
                    Your profile stays private until it has been reviewed and
                    approved. Approval, verification, and public indexing are
                    separate checks.
                  </p>
                </li>
              </ol>
            </div>
          </section>

          <section className='rounded-[30px] border border-white bg-white p-5 shadow-[0_14px_38px_rgba(16,54,49,0.08)] sm:rounded-[32px] sm:p-8'>
            <SignupForm
              callbackURL='/dashboard/supplier'
              heading='Create your supplier account'
              introduction='Start with an account. After email verification, you can build and submit your supplier profile.'
              verificationMessage='You will continue to supplier setup.'
            />
          </section>
        </div>
      </div>

      <Suspense fallback={null}>
        <RedirectIfAuthenticated redirectTo='/dashboard/supplier' />
      </Suspense>
    </main>
  );
}
