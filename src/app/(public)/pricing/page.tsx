import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Check } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Supplier pricing',
  description:
    'GrowMeOnline supplier plans, benefits, and the first five free enquiries.'
};

const benefits = [
  'Reviewed supplier listing on GrowMeOnline',
  'Business profile with logo and up to 6 photos',
  'Customer enquiries via WhatsApp and in-app messaging',
  'Supplier dashboard with enquiry tracking',
  'Listed in category browsing and search',
  'Reviewed badge shown to customers'
];

export default function PricingPage() {
  return (
    <main className='min-h-screen bg-[#f7f9fa] px-5 py-12 text-[#090f24] sm:px-8 sm:py-16'>
      <div className='mx-auto max-w-[1200px]'>
        <Link
          href='/'
          className='text-sm font-semibold text-[#135858] hover:underline'
        >
          <span aria-hidden='true'>←</span> Back to GrowMeOnline
        </Link>
        <header className='mx-auto mt-8 max-w-[760px] text-center'>
          <p className='text-sm font-semibold tracking-wide text-[#135858] uppercase'>
            Supplier pricing
          </p>
          <h1 className='mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl'>
            Your first 5 enquiries are free
          </h1>
          <p className='mx-auto mt-4 max-w-[680px] text-sm leading-6 text-[#62748e] sm:text-base'>
            Receive your first 5 customer enquiries at no cost after your
            supplier profile is approved and reviewed. No commission or
            per-lead fee is charged.
          </p>
        </header>

        <div className='mx-auto mt-8 grid max-w-[760px] gap-5 md:grid-cols-2'>
          <PlanCard
            name='Supplier Annual'
            price='R1,200'
            period='/ year'
            note='Save R1,200 compared with month-to-month billing.'
            badge='Reviewed listing'
            cta='Choose annual'
          />
          <PlanCard
            name='Supplier Monthly'
            price='R200'
            period='/ month'
            note='Month-to-month access with no annual commitment.'
            cta='Choose monthly'
          />
        </div>
      </div>
    </main>
  );
}

function PlanCard({
  name,
  price,
  period,
  note,
  badge,
  cta
}: {
  name: string;
  price: string;
  period: string;
  note: string;
  badge?: string;
  cta: string;
}) {
  return (
    <article className='flex min-h-full flex-col rounded-2xl border border-[#dce9e7] bg-white p-6 shadow-[0_12px_30px_rgba(9,15,36,0.08)]'>
      <div className='flex items-start justify-between gap-3'>
        <p className='text-sm font-bold'>{name}</p>
        {badge ? (
          <span className='inline-flex items-center gap-1 rounded-full bg-[#edf8f4] px-2.5 py-1 text-xs font-semibold text-[#188754]'>
            <BadgeCheck aria-hidden='true' className='size-3.5' />
            {badge}
          </span>
        ) : (
          <span className='rounded-full bg-[#f1f5f7] px-2.5 py-1 text-xs font-semibold text-[#62748e]'>
            Flexible
          </span>
        )}
      </div>
      <div className='mt-5 flex items-end gap-2'>
        <p className='text-4xl font-extrabold tracking-tight'>{price}</p>
        <p className='pb-1 text-sm italic text-[#62748e]'>{period}</p>
      </div>
      <p className='mt-1 text-xs leading-5 text-[#62748e]'>{note}</p>
      <ul className='mt-5 space-y-3'>
        {benefits.map((benefit) => (
          <li
            key={benefit}
            className='flex items-start gap-2 text-sm leading-5 text-[#263746]'
          >
            <Check
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0 text-[#16a66a]'
              strokeWidth={2.5}
            />
            {benefit}
          </li>
        ))}
      </ul>
      <Link
        href='/supplier/join'
        className='mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
      >
        {cta}
        <ArrowRight aria-hidden='true' className='size-4' />
      </Link>
      <p className='mt-3 text-center text-xs leading-5 text-[#62748e]'>
        Billing activation and terms are confirmed before payment.
      </p>
    </article>
  );
}
