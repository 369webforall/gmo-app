import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms and Conditions',
  description: 'Terms for using GrowMeOnline supplier and customer services.'
};

export default function TermsPage() {
  return (
    <main className='min-h-screen bg-[#f7f9fa] px-5 py-12 text-[#090f24] sm:px-8 sm:py-16'>
      <article className='mx-auto max-w-3xl rounded-3xl border border-[#dfe7e4] bg-white p-6 sm:p-10'>
        <Link
          href='/'
          className='text-sm font-semibold text-[#135858] hover:underline'
        >
          <span aria-hidden='true'>←</span> Back to GrowMeOnline
        </Link>
        <h1 className='mt-6 text-3xl font-bold tracking-tight'>
          Terms and Conditions
        </h1>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          By using GrowMeOnline, you agree to provide accurate information,
          use the platform lawfully, and respect other users. GrowMeOnline
          may review or remove profiles and submissions that are misleading,
          inactive, abusive, or outside the scope of the pilot.
        </p>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          Supplier listings and reviewed profiles do not guarantee a customer,
          appointment, response, result, or service outcome. Suppliers remain
          responsible for their quotations, availability, work, and legal
          obligations.
        </p>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          Questions about these terms may be sent to{' '}
          <a
            href='mailto:info@growmeonline.co.za'
            className='font-semibold text-[#135858] hover:underline'
          >
            info@growmeonline.co.za
          </a>
          .
        </p>
      </article>
    </main>
  );
}
