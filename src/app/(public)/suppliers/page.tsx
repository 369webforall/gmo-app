import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BadgeCheck, MapPin, Store } from 'lucide-react';
import {
  listPublicSupplierCategories,
  listPublicSupplierCities,
  listPublicSuppliers
} from '@/server/public-suppliers';

export const metadata: Metadata = {
  title: 'Find local service providers',
  description:
    'Browse approved and verified GrowMeOnline suppliers for pilot home services.'
};

type SearchParams = Promise<{
  category?: string;
  city?: string;
  page?: string;
}>;

export default function SuppliersPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className='relative isolate min-h-screen overflow-hidden bg-[#f2f7f5] px-5 py-6 text-[#102b2a] sm:px-8 sm:py-9'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-56 right-[-12rem] -z-10 size-[42rem] rounded-full bg-[#d8ece6] opacity-80 blur-3xl'
      />
      <div className='mx-auto max-w-6xl'>
        <nav
          aria-label='Supplier directory navigation'
          className='flex items-center justify-between gap-4'
        >
          <Link
            href='/'
            className='inline-flex items-center gap-2 text-sm font-bold tracking-tight text-[#183b37] transition-colors hover:text-[#135858]'
          >
            <Image
              src='/growmeonline-logo.png'
              alt=''
              width={32}
              height={32}
              className='size-8 object-contain'
            />
            GrowMeOnline
          </Link>
          <Link
            href='/supplier/join'
            className='inline-flex h-10 items-center gap-1.5 rounded-full border border-[#cbded8] bg-white/80 px-4 text-xs font-semibold text-[#135858] transition-colors hover:bg-white sm:text-sm'
          >
            List your business
            <ArrowRight aria-hidden='true' className='size-3.5' />
          </Link>
        </nav>

        <header className='relative mt-7 overflow-hidden rounded-[30px] border border-[#d6e7e1] bg-gradient-to-br from-[#e2f1ec] via-[#f8fbf9] to-[#dcefe9] p-6 shadow-[0_16px_45px_rgba(16,54,49,0.07)] sm:rounded-[36px] sm:p-9 lg:p-11'>
          <div
            aria-hidden='true'
            className='absolute -top-20 left-[42%] size-64 rounded-full bg-white/70 blur-3xl'
          />
          <div className='relative grid items-center gap-7 lg:grid-cols-[1fr_0.88fr] lg:gap-10'>
            <div className='max-w-2xl'>
              <p className='inline-flex items-center gap-2 rounded-full border border-[#c8dfd7] bg-white/80 px-3 py-1.5 text-xs font-bold tracking-wide text-[#135858] uppercase'>
                <BadgeCheck aria-hidden='true' className='size-4' />
                Pilot supplier directory
              </p>
              <h1 className='mt-5 text-4xl leading-[1.05] font-bold tracking-[-0.04em] text-balance text-[#102b2a] sm:text-5xl lg:text-[3.5rem]'>
                Find the right local service provider.
              </h1>
              <p className='mt-4 max-w-xl text-sm leading-7 text-[#526b65] sm:text-base sm:leading-8'>
                Explore approved and verified businesses by service and area.
                Review each profile and choose how you want to get in touch.
              </p>
              <div className='mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#526b65] sm:text-sm'>
                <span className='inline-flex items-center gap-2'>
                  <BadgeCheck
                    aria-hidden='true'
                    className='size-4 text-[#16875b]'
                  />
                  Profiles reviewed before listing
                </span>
                <span className='inline-flex items-center gap-2'>
                  <MapPin
                    aria-hidden='true'
                    className='size-4 text-[#16875b]'
                  />
                  Service areas shown on each profile
                </span>
              </div>
            </div>

            <figure className='relative mx-auto hidden w-full max-w-[500px] overflow-hidden rounded-[24px] border border-white/90 bg-white/75 p-2 shadow-[0_18px_40px_rgba(16,54,49,0.12)] sm:rounded-[28px] sm:p-3 lg:block'>
              <div className='relative aspect-[1.92] overflow-hidden rounded-[18px] sm:rounded-[22px]'>
                <Image
                  src='/growmeonline-marketplace-illustration.png'
                  alt='Illustration of customers and local businesses connecting through GrowMeOnline'
                  fill
                  loading='eager'
                  sizes='(max-width: 1024px) 100vw, 42vw'
                  className='object-cover'
                />
              </div>
              <figcaption className='px-2 pt-2 text-center text-[11px] leading-4 text-[#627873]'>
                Connecting customers with local businesses
              </figcaption>
            </figure>
          </div>
        </header>

        <Suspense fallback={<DirectoryFallback />}>
          <SupplierDirectory searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SupplierDirectory({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const params = await searchParams;
  const categorySlug = first(params.category);
  const citySlug = first(params.city);
  const page = Number(first(params.page));
  const [categories, cities, result] = await Promise.all([
    listPublicSupplierCategories(),
    listPublicSupplierCities(),
    listPublicSuppliers({
      categorySlug,
      citySlug,
      page: Number.isSafeInteger(page) && page > 0 ? page : 1
    })
  ]);

  return (
    <>
      <form
        method='get'
        action='/suppliers'
        className='relative z-10 -mt-5 grid gap-3 rounded-3xl border border-white bg-white p-4 shadow-[0_16px_40px_rgba(16,54,49,0.12)] sm:-mt-7 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5'
      >
        <label className='text-xs font-bold tracking-wide text-[#526b65] uppercase'>
          Service
          <select
            name='category'
            defaultValue={categorySlug ?? ''}
            className='mt-2 h-12 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37] outline-none transition focus-visible:ring-2 focus-visible:ring-[#135858]'
          >
            <option value=''>All services</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className='text-xs font-bold tracking-wide text-[#526b65] uppercase'>
          Area
          <select
            name='city'
            defaultValue={citySlug ?? ''}
            className='mt-2 h-12 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37] outline-none transition focus-visible:ring-2 focus-visible:ring-[#135858]'
          >
            <option value=''>All areas</option>
            {cities.map((city) => (
              <option key={city.id} value={city.slug}>
                {city.name}, {city.province.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type='submit'
          className='inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#135858] px-6 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(19,88,88,0.18)] transition-colors hover:bg-[#0f4b4b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858]'
        >
          Show suppliers
          <ArrowRight aria-hidden='true' className='size-4' />
        </button>
      </form>

      <div className='mt-7 flex flex-wrap items-end justify-between gap-3'>
        <div>
          <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
            Local businesses
          </p>
          <h2 className='mt-1 text-2xl font-bold tracking-tight text-[#102b2a]'>
            Explore suppliers
          </h2>
        </div>
        <p className='inline-flex items-center rounded-full border border-[#d7e5df] bg-white/80 px-3.5 py-2 text-sm font-semibold text-[#36554f]'>
          {result.total} verified supplier{result.total === 1 ? '' : 's'}
        </p>
      </div>

      {result.suppliers.length === 0 ? (
        <section
          aria-labelledby='no-suppliers-heading'
          className='mt-5 rounded-3xl border border-[#dce8e3] bg-white px-5 py-12 text-center shadow-[0_8px_24px_rgba(16,54,49,0.05)]'
        >
          <h2 id='no-suppliers-heading' className='text-xl font-bold text-[#102b2a]'>
            No suppliers match this search yet
          </h2>
          <p className='mx-auto mt-2 max-w-lg text-sm leading-6 text-[#627873]'>
            Only active, approved, and verified suppliers appear here. Try a
            different service or area, or browse all available suppliers.
          </p>
          <Link
            href='/suppliers'
            className='mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
          >
            Clear filters and browse all
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
        </section>
      ) : (
        <div className='mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
          {result.suppliers.map((supplier) => {
            const cover = supplier.mediaAssets.find(
              (asset) => asset.purpose === 'COVER'
            );
            const logo = supplier.mediaAssets.find(
              (asset) => asset.purpose === 'LOGO'
            );
            const initials = supplier.businessName
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join('')
              .toUpperCase();

            return (
              <article
                key={supplier.id}
                className='group overflow-hidden rounded-3xl border border-[#dce8e3] bg-white shadow-[0_6px_22px_rgba(16,54,49,0.06)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(16,54,49,0.12)]'
              >
                <Link
                  href={`/b/${supplier.slug}`}
                  aria-label={`View ${supplier.businessName} profile`}
                  className='block h-full focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#135858]'
                >
                  <div className='relative h-52 overflow-hidden bg-gradient-to-br from-[#dcefe9] via-[#f2f8f5] to-[#cfe4dc]'>
                    {cover ? (
                      <Image
                        src={`/api/media/${cover.id}`}
                        alt={cover.altText ?? `${supplier.businessName} cover`}
                        fill
                        sizes='(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw'
                        className='object-cover transition-transform duration-500 group-hover:scale-[1.04]'
                      />
                    ) : (
                      <>
                        <div
                          aria-hidden='true'
                          className='absolute -top-16 -right-10 size-48 rounded-full bg-white/70 blur-2xl'
                        />
                        <div className='absolute inset-0 flex flex-col items-center justify-center gap-2'>
                          <span className='grid size-20 place-items-center rounded-[26px] border border-white/80 bg-white/80 text-2xl font-bold tracking-tight text-[#135858] shadow-sm'>
                            {initials || <Store className='size-8' />}
                          </span>
                          <span className='text-xs font-semibold text-[#52716a]'>
                            Local business
                          </span>
                        </div>
                      </>
                    )}
                    <span className='absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-xs font-bold text-[#276a4b] shadow-sm'>
                      <BadgeCheck aria-hidden='true' className='size-3.5' />
                      Verified
                    </span>
                    {logo && (
                      <span className='absolute bottom-3 left-4 grid size-14 place-items-center overflow-hidden rounded-2xl border border-white/90 bg-white p-1.5 shadow-md'>
                        <Image
                          src={`/api/media/${logo.id}`}
                          alt={`${supplier.businessName} logo`}
                          width={56}
                          height={56}
                          className='size-full object-contain'
                        />
                      </span>
                    )}
                  </div>

                  <div className='flex min-h-[220px] flex-col p-5'>
                    <h3 className='line-clamp-1 text-xl font-bold tracking-tight text-[#142f2b]'>
                      {supplier.businessName}
                    </h3>
                    {supplier.tagline && (
                      <p className='mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#657872]'>
                        {supplier.tagline}
                      </p>
                    )}
                    <div className='mt-4 flex flex-wrap gap-2'>
                      {supplier.categories.slice(0, 2).map((item) => (
                        <span
                          key={item.category.slug}
                          className='rounded-full border border-[#dce9e4] bg-[#f5faf7] px-3 py-1 text-xs font-semibold text-[#315850]'
                        >
                          {item.category.name}
                        </span>
                      ))}
                      {supplier.categories.length > 2 && (
                        <span className='rounded-full border border-[#dce9e4] bg-[#f5faf7] px-3 py-1 text-xs font-semibold text-[#315850]'>
                          +{supplier.categories.length - 2} more
                        </span>
                      )}
                    </div>
                    <p className='mt-4 flex items-center gap-2 text-sm text-[#657872]'>
                      <MapPin
                        aria-hidden='true'
                        className='size-4 shrink-0 text-[#135858]'
                      />
                      <span className='line-clamp-1'>
                        {supplier.serviceAreas
                          .map((item) => item.city.name)
                          .join(', ')}
                      </span>
                    </p>
                    <span className='mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold text-[#135858]'>
                      View business profile
                      <ArrowRight
                        aria-hidden='true'
                        className='size-4 transition-transform group-hover:translate-x-1'
                      />
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      )}

      <section className='mt-10 flex flex-col justify-between gap-4 rounded-3xl border border-[#d5e6df] bg-gradient-to-r from-[#e3f1ec] to-[#f8fbf9] p-6 sm:flex-row sm:items-center sm:p-8'>
        <div>
          <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
            For local businesses
          </p>
          <h2 className='mt-2 text-xl font-bold tracking-tight text-[#102b2a]'>
            Want customers to discover your business?
          </h2>
          <p className='mt-1 text-sm leading-6 text-[#526b65]'>
            Create a profile and submit it for review before it becomes public.
          </p>
        </div>
        <Link
          href='/supplier/join'
          className='inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
        >
          List your business
          <ArrowRight aria-hidden='true' className='size-4' />
        </Link>
      </section>
    </>
  );
}

function DirectoryFallback() {
  return (
    <div className='relative z-10 -mt-5 rounded-3xl border border-white bg-white p-5 shadow-[0_16px_40px_rgba(16,54,49,0.1)] sm:-mt-7'>
      <p className='text-sm font-semibold text-[#315850]' role='status'>
        Loading supplier directory…
      </p>
      <div className='mt-4 grid gap-3 sm:grid-cols-3'>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            aria-hidden='true'
            className='h-12 animate-pulse rounded-xl bg-[#edf4f1]'
          />
        ))}
      </div>
    </div>
  );
}

function first(value: string | undefined) {
  return value || undefined;
}
