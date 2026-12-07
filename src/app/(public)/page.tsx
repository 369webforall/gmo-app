import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { randomUUID } from 'node:crypto';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { recordFunnelEvent } from '@/server/funnel-events';
import { Features } from '@/components/landing/features';
import { HomepageAuthActions } from '@/components/landing/homepage-auth-actions';
import { HomepageSections } from '@/components/landing/homepage-sections';
import {
  PILOT_CATEGORIES,
  PILOT_CITIES
} from '@/features/enquiries/pilot-catalog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

const supplierCategoryColumns = [
  [
    { name: 'Accommodation', slug: 'accommodation' },
    { name: 'Agriculture', slug: 'agriculture' },
    { name: 'Animal', slug: 'animal' },
    { name: 'Cleaning services', slug: 'cleaning-services' },
    { name: 'Construction', slug: 'construction' },
    { name: 'Cosmetics', slug: 'cosmetics' },
    { name: 'Digital Marketing', slug: 'digital-marketing' },
    { name: 'Hospitality', slug: 'hospitality' },
    { name: 'Information Technology', slug: 'information-technology' },
    { name: 'Motor Vehicle', slug: 'motor-vehicle' },
    { name: 'Natural Products', slug: 'natural-products' },
    { name: 'Pest Control', slug: 'pest-control' },
    { name: 'Professional Education', slug: 'professional-education' },
    { name: 'Rentals', slug: 'rentals' },
    { name: 'Vehicle Services', slug: 'vehicle-services' }
  ],
  [
    { name: 'Accounting', slug: 'accounting' },
    { name: 'AI Services', slug: 'ai-services' },
    { name: 'Building', slug: 'building' },
    { name: 'Computing', slug: 'computing' },
    { name: 'Consulting', slug: 'consulting' },
    { name: 'Cosmetology', slug: 'cosmetology' },
    { name: 'Education and Training', slug: 'education-and-training' },
    { name: 'Household Services', slug: 'household-services' },
    { name: 'Legal', slug: 'legal' },
    { name: 'Music & Audio', slug: 'music-audio' },
    { name: 'Other', slug: 'other' },
    { name: 'Photography', slug: 'photography' },
    { name: 'Programming & Tech', slug: 'programming-tech' },
    { name: 'Website Design', slug: 'website-design' },
    { name: 'Styling', slug: 'styling' }
  ]
];

const journeys = [
  {
    label: 'Customer Journey',
    title: 'Find a supplier you can trust',
    steps: [
      'Browse verified suppliers by category and location',
      "Send an enquiry straight from a supplier's profile",
      'The GrowMeOnline team reviews and forwards your enquiry',
      'The supplier responds and you get the job done'
    ]
  },
  {
    label: 'Supplier Journey',
    title: 'Turn enquiries into qualified leads',
    steps: [
      'List your business with a free supplier profile',
      'Get verified by the GrowMeOnline team',
      'Receive qualified customer leads in your dashboard',
      'Grow your business with a trusted public profile'
    ]
  }
];

type SearchParams = Promise<{
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}>;

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className='min-h-screen overflow-x-clip bg-white text-[#090f24]'>
      <Suspense fallback={null}>
        <LandingViewTracker searchParams={searchParams} />
      </Suspense>
      <header className='sticky top-0 z-50 border-b border-[#edf0f4] bg-white/95 px-5 shadow-[0_1px_10px_rgba(9,15,36,0.04)] backdrop-blur-md sm:px-8'>
        <nav
          aria-label='Main navigation'
          className='mx-auto grid max-w-[1100px] grid-cols-[1fr_auto] items-center py-3 xl:grid-cols-[1fr_auto_1fr]'
        >
          <Link
            href='/'
            aria-label='GrowMeOnline home'
            className='inline-flex items-center gap-2.5 justify-self-start'
          >
            <Image
              src='/growmeonline-logo.png'
              alt=''
              width={38}
              height={38}
              priority
            />
            <span className='text-xl font-bold tracking-tight text-[#090f24]'>
              GrowMe<span className='text-[#135858]'>Online</span>
            </span>
          </Link>
          <div className='hidden items-center gap-5 xl:flex'>
            <Link
              href='/suppliers'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              Suppliers
            </Link>
            <Link
              href='#how-it-works'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              How It Works
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type='button'
                    className='group inline-flex h-10 items-center gap-1 whitespace-nowrap text-sm font-medium text-[#090f24] transition-colors hover:text-[#135858]'
                  >
                    Categories
                    <ChevronDown
                      aria-hidden='true'
                      className='size-3.5 transition-transform group-data-[popup-open]:rotate-180'
                    />
                  </button>
                }
              />
              <DropdownMenuContent
                align='center'
                sideOffset={10}
                className='max-h-[min(72vh,620px)] w-[500px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-[#e5ebf0] bg-white p-3 text-[#090f24] shadow-[0_14px_38px_rgba(15,23,42,0.12)]'
              >
                <div className='grid grid-cols-2 gap-x-3'>
                  {supplierCategoryColumns.map((column, columnIndex) => (
                    <div key={columnIndex} className='grid content-start'>
                      {column.map((category) => (
                        <DropdownMenuItem
                          key={category.slug}
                          render={
                            <Link
                              href={`/suppliers?category=${category.slug}`}
                              className='flex min-h-9 w-full items-center rounded-md px-2 text-sm font-medium text-[#141b2d] transition-colors hover:text-[#135858]'
                            >
                              {category.name}
                            </Link>
                          }
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link
              href='#pricing'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              Pricing
            </Link>
            <Link
              href='#about'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              About Us
            </Link>
            <Link
              href='#blog'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              Blog
            </Link>
            <Link
              href='#contact-form'
              className='whitespace-nowrap text-sm font-medium text-[#62748e] transition-colors hover:text-[#135858]'
            >
              Contact Us
            </Link>
          </div>
          <div className='flex items-center justify-self-end gap-3 sm:gap-4'>
            <HomepageAuthActions />
            <Link
              href='/supplier/join'
              className='inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl bg-[#135858] px-3 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(19,88,88,0.2)] transition-colors hover:bg-[#0f4b4b] sm:px-5 sm:text-sm'
            >
              List My Business
            </Link>
          </div>
        </nav>
      </header>

      <section className='relative isolate overflow-hidden bg-[#f2f8f6] px-5 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-20'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute -top-32 right-[-8rem] -z-10 size-[30rem] rounded-full bg-[#d9efeb] opacity-70 blur-3xl'
        />
        <div className='mx-auto grid max-w-[1376px] items-center gap-9 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12'>
          <div className='max-w-[640px]'>
            <p className='inline-flex items-center gap-2 rounded-full border border-[#cfe4df] bg-white/80 px-3.5 py-2 text-xs font-semibold tracking-wide text-[#135858] uppercase shadow-sm'>
              <span
                aria-hidden='true'
                className='size-2 rounded-full bg-[#16a66a]'
              />
              Johannesburg &amp; Pretoria home-service pilot
            </p>
            <h1 className='mt-6 max-w-[620px] text-[2.65rem] leading-[1.08] font-bold tracking-[-0.045em] text-balance text-[#090f24] sm:text-5xl lg:text-[3.65rem]'>
              Find a trusted{' '}
              <span className='text-[#135858]'>local service provider.</span>
            </h1>
            <p className='mt-5 max-w-[570px] text-base leading-7 text-[#52677a] sm:text-lg sm:leading-8'>
              Browse reviewed business profiles by service and area. Clear
              information helps you choose your next step with confidence.
            </p>

            <form
              action='/suppliers'
              method='get'
              className='mt-7 grid gap-3 rounded-2xl border border-[#dce9e7] bg-white p-4 shadow-[0_14px_36px_rgba(19,88,88,0.1)] sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5'
            >
              <label
                htmlFor='hero-category'
                className='text-xs font-semibold tracking-wide text-[#52677a] uppercase'
              >
                What service?
                <select
                  id='hero-category'
                  name='category'
                  defaultValue=''
                  className='mt-2 h-12 w-full rounded-xl border border-[#dbe5e7] bg-white px-3 text-sm font-medium text-[#142b36] outline-none transition focus-visible:ring-2 focus-visible:ring-[#135858]'
                >
                  <option value=''>All services</option>
                  {PILOT_CATEGORIES.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label
                htmlFor='hero-city'
                className='text-xs font-semibold tracking-wide text-[#52677a] uppercase'
              >
                Where?
                <select
                  id='hero-city'
                  name='city'
                  defaultValue=''
                  className='mt-2 h-12 w-full rounded-xl border border-[#dbe5e7] bg-white px-3 text-sm font-medium text-[#142b36] outline-none transition focus-visible:ring-2 focus-visible:ring-[#135858]'
                >
                  <option value=''>All areas</option>
                  {PILOT_CITIES.map((city) => (
                    <option key={city.id} value={city.slug}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type='submit'
                className='inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(19,88,88,0.18)] transition-colors hover:bg-[#0f4b4b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858]'
              >
                Find suppliers
                <ArrowRight aria-hidden='true' className='size-4' />
              </button>
            </form>

            <div className='mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#52677a] sm:text-sm'>
              <span className='inline-flex items-center gap-2'>
                <Check
                  aria-hidden='true'
                  className='size-4 text-[#16875b]'
                  strokeWidth={2.5}
                />
                Profiles reviewed before public listing
              </span>
              <span className='inline-flex items-center gap-2'>
                <Check
                  aria-hidden='true'
                  className='size-4 text-[#16875b]'
                  strokeWidth={2.5}
                />
                Suppliers control public contact details
              </span>
            </div>
            <div className='mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm'>
              <Link
                href='/suppliers'
                className='font-semibold text-[#135858] underline decoration-[#9fc8be] underline-offset-4 hover:text-[#0f4b4b]'
              >
                Browse the full directory
              </Link>
              <Link
                href='/supplier/join'
                className='inline-flex items-center gap-1.5 font-semibold text-[#263746] hover:text-[#135858]'
              >
                Are you a supplier? List your business
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
            </div>
            <Link
              href='/signup'
              className='mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#62748e] hover:text-[#135858]'
            >
              Create a client account to manage your profile and enquiries
              <ArrowRight aria-hidden='true' className='size-3.5' />
            </Link>
          </div>

          <div className='relative mx-auto w-full max-w-[760px]'>
            <div
              aria-hidden='true'
              className='absolute -inset-3 -z-10 rounded-[32px] bg-white/60 blur-xl'
            />
            <div className='relative aspect-[1.92] overflow-hidden rounded-[24px] border border-white bg-white p-2 shadow-[0_24px_60px_rgba(19,88,88,0.14)] sm:rounded-[30px] sm:p-3'>
              <div className='relative size-full overflow-hidden rounded-[18px] sm:rounded-[22px]'>
                <Image
                  src='/growmeonline-marketplace-illustration.png'
                  alt='A customer and a local business owner connecting through GrowMeOnline'
                  fill
                  priority
                  sizes='(max-width: 1024px) 100vw, 58vw'
                  className='object-cover'
                />
              </div>
            </div>
            <p className='mt-3 text-center text-xs text-[#62748e]'>
              Helping customers and local businesses take the next step
            </p>
          </div>
        </div>
      </section>

      <Features />

      <section
        id='how-it-works'
        className='scroll-mt-24 bg-white px-5 py-20 sm:px-8 sm:py-24'
      >
        <div className='mx-auto max-w-[1368px]'>
          <div className='mx-auto max-w-[780px] text-center'>
            <p className='text-sm font-semibold tracking-wide text-[#135858] uppercase'>
              How It Works
            </p>
            <h2 className='mt-3 text-3xl leading-tight font-bold tracking-tight text-[#090f24] text-balance sm:text-4xl'>
              Two journeys, one trusted platform
            </h2>
            <p className='mt-4 text-base leading-7 text-[#62748e] sm:text-lg sm:leading-8'>
              Whether you&apos;re looking for a supplier or looking for
              customers, GrowMeOnline keeps it simple from start to finish.
            </p>
          </div>
          <div className='mt-10 grid gap-6 lg:grid-cols-2'>
            {journeys.map((journey) => (
              <article
                key={journey.label}
                className='rounded-3xl border border-[#e1e8ef] bg-white px-6 py-7 shadow-[0_2px_5px_rgba(15,23,42,0.07)] sm:px-9 sm:py-9'
              >
                <p className='text-sm font-semibold tracking-wide text-[#135858] uppercase'>
                  {journey.label}
                </p>
                <h3 className='mt-3 text-xl font-semibold tracking-tight text-[#090f24] sm:text-2xl'>
                  {journey.title}
                </h3>
                <ol className='mt-6 space-y-4 sm:space-y-5'>
                  {journey.steps.map((step, index) => (
                    <li key={step} className='flex items-center gap-4'>
                      <span className='grid size-9 shrink-0 place-items-center rounded-full bg-[#135858] text-sm font-semibold text-white'>
                        {index + 1}
                      </span>
                      <span className='text-sm leading-6 text-[#090f24] sm:text-base'>
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
          <div className='mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row'>
            <Link
              href='/suppliers'
              className='inline-flex h-[50px] items-center justify-center gap-2 rounded-2xl border border-[#e1e8ef] bg-white px-7 text-sm font-semibold text-[#090f24] transition-colors hover:bg-[#f8fafc]'
            >
              <Check
                aria-hidden='true'
                className='size-4 text-[#16a66a]'
                strokeWidth={2.5}
              />
              Browse Suppliers
            </Link>
            <Link
              href='/supplier/join'
              className='inline-flex h-[50px] items-center justify-center rounded-2xl bg-[#135858] px-7 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(19,88,88,0.2)] transition-colors hover:bg-[#0f4b4b]'
            >
              List My Business
            </Link>
          </div>
          <p className='mt-5 text-center text-xs leading-5 text-[#718096]'>
            Requests are reviewed during staffed hours. GrowMeOnline does not
            perform the work or guarantee a supplier, appointment or outcome.
          </p>
        </div>
      </section>

      <HomepageSections />
    </main>
  );
}

async function LandingViewTracker({
  searchParams
}: {
  searchParams: Promise<{
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  }>;
}) {
  await connection();
  const params = await searchParams;

  await recordFunnelEvent({
    type: 'LANDING_VIEWED',
    sessionKey: randomUUID(),
    attribution: {
      utmSource: params.utm_source,
      utmMedium: params.utm_medium,
      utmCampaign: params.utm_campaign
    }
  });

  return null;
}
