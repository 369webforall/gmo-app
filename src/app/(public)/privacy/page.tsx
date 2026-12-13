import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How GrowMeOnline handles account and enquiry information.'
};

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          GrowMeOnline collects the account, supplier profile, and enquiry
          information needed to operate the service, review submissions, and
          coordinate introductions. Customer contact details are handled only
          for the request and supporting follow-up described by the platform.
        </p>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          Direct contact details may not be shown publicly on every supplier
          profile. GrowMeOnline may share relevant request details with a
          supplier only after the required contact verification and sharing
          approval steps are complete.
        </p>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          If you choose to use the AI chat, your messages are sent to OpenAI to
          generate responses. Please do not share sensitive information. Contact
          details and a summary may be saved for follow-up and are scheduled for
          deletion after three days without chat activity. An internal
          notification may send the lead ID, but not contact details, to our n8n
          workflow. OpenAI processes information under its own terms.
        </p>
        <p className='mt-4 text-sm leading-7 text-[#62748e]'>
          Privacy questions or account data requests may be sent to{' '}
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
