import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Store,
  X
} from 'lucide-react';
import {
  listPublicSupplierCategories,
  listPublicSupplierCities,
  listPublicSuppliers
} from '@/server/public-suppliers';

export const metadata: Metadata = {
  title: 'Find local service providers',
  description:
    'Browse reviewed GrowMeOnline suppliers for pilot home services.'
};

type SearchParams = Promise<{
  category?: string;
  city?: string;
  search?: string;
  page?: string;
}>;

export default function SuppliersPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className='relative isolate min-h-screen overflow-x-clip bg-[#f4f8f6] text-[#102b2a]'>
      <nav
        aria-label='Supplier directory navigation'
        className='fixed inset-x-0 top-0 z-50 border-b border-[#d6e7e1]/80 bg-[#f4f8f6]/90 backdrop-blur-md'
      >
        <div className='mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8'>
          <Link
            href='/'
            className='inline-flex items-center gap-2 rounded-md text-sm font-bold tracking-tight text-[#183b37] transition-colors hover:text-[#135858] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#135858]'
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
            className='inline-flex h-10 items-center gap-1.5 rounded-full border border-[#cbded8] bg-white px-4 text-sm font-semibold whitespace-nowrap text-[#135858] transition-colors hover:border-[#135858] hover:bg-[#f0f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858]'
          >
            List your business
            <ArrowRight aria-hidden='true' className='size-3.5' />
          </Link>
        </div>
      </nav>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-40 right-[-10rem] -z-10 size-[36rem] rounded-full bg-[#d8ece6] opacity-70 blur-3xl'
      />
      <div className='mx-auto max-w-6xl px-4 pt-14 pb-5 sm:px-6 sm:pt-16 lg:px-8'>
        <header className='mt-6 overflow-hidden rounded-3xl border border-[#d6e7e1] bg-gradient-to-br from-[#e2f1ec] via-[#f8fbf9] to-[#dcefe9] shadow-[0_12px_36px_rgba(16,54,49,0.06)]'>
          <div className='grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1.15fr_0.85fr] md:gap-8 lg:px-10 lg:py-9'>
            <div>
              <p className='inline-flex items-center gap-2 rounded-full border border-[#c8dfd7] bg-white/80 px-3 py-1.5 text-[11px] font-bold tracking-wide text-[#135858] uppercase'>
                <BadgeCheck aria-hidden='true' className='size-4' />
                Pilot supplier directory
              </p>
              <h1 className='mt-4 text-3xl leading-[1.08] font-bold tracking-[-0.03em] text-balance sm:text-4xl lg:text-[2.9rem]'>
                Find the right local service provider.
              </h1>
              <p className='mt-3 max-w-lg text-sm leading-6 text-[#526b65] sm:text-base sm:leading-7'>
                Explore reviewed businesses by service and area.
                Review each profile and choose how you want to get in touch.
              </p>
              <ul className='mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#3f5c56] sm:text-sm'>
                <li className='inline-flex items-center gap-2'>
                  <BadgeCheck
                    aria-hidden='true'
                    className='size-4 text-[#16875b]'
                  />
                  Profiles reviewed before listing
                </li>
                <li className='inline-flex items-center gap-2'>
                  <MapPin
                    aria-hidden='true'
                    className='size-4 text-[#16875b]'
                  />
                  Service areas shown on each profile
                </li>
              </ul>
            </div>

            <figure className='hidden md:block'>
              <div className='relative aspect-[1.6] overflow-hidden rounded-2xl border border-white/90 bg-white/70 shadow-[0_14px_32px_rgba(16,54,49,0.12)]'>
                <Image
                  src='/growmeonline-marketplace-illustration.png'
                  alt='Illustration of customers and local businesses connecting through GrowMeOnline'
                  fill
                  loading='eager'
                  sizes='(max-width: 1024px) 45vw, 480px'
                  className='object-cover'
                />
              </div>
              <figcaption className='pt-2 text-center text-[11px] leading-4 text-[#627873]'>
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
  const search = first(params.search);
  const rawPage = Number(first(params.page));
  const currentPage =
    Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [categories, cities, result] = await Promise.all([
    listPublicSupplierCategories(),
    listPublicSupplierCities(),
    listPublicSuppliers({ categorySlug, citySlug, search, page: currentPage })
  ]);
  if (currentPage > result.pageCount) {
    redirect(
      buildHref({
        category: categorySlug,
        city: citySlug,
        search,
        page: result.pageCount
      })
    );
  }
  const activeCategory = categories.find(
    (category) => category.slug === categorySlug
  );
  const activeCity = cities.find((city) => city.slug === citySlug);
  const hasFilters = Boolean(activeCategory || activeCity || search);
  const heading = buildHeading(activeCategory?.name, activeCity?.name);

  return (
    <>
      <form
        method='get'
        action='/suppliers'
        className='relative z-20 -mt-6 rounded-2xl border border-[#e1ebe7] bg-white p-4 shadow-[0_14px_36px_rgba(16,54,49,0.12)] sm:-mt-7 sm:p-5 lg:sticky lg:top-20'
      >
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto] lg:items-end'>
          <label className='text-[11px] font-bold tracking-wide text-[#526b65] uppercase'>
            Name
            <input
              type='search'
              name='search'
              defaultValue={search ?? ''}
              placeholder='Search suppliers'
              className='mt-1.5 h-12 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37] outline-none transition focus-visible:border-[#135858] focus-visible:ring-2 focus-visible:ring-[#135858]/30'
            />
          </label>
          <label className='text-[11px] font-bold tracking-wide text-[#526b65] uppercase'>
            Service
            <select
              name='category'
              defaultValue={categorySlug ?? ''}
              className='mt-1.5 h-12 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37] transition outline-none focus-visible:border-[#135858] focus-visible:ring-2 focus-visible:ring-[#135858]/30'
            >
              <option value=''>All services</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className='text-[11px] font-bold tracking-wide text-[#526b65] uppercase'>
            Area
            <select
              name='city'
              defaultValue={citySlug ?? ''}
              className='mt-1.5 h-12 w-full rounded-xl border border-[#dce7e3] bg-white px-3 text-sm font-medium text-[#173c37] transition outline-none focus-visible:border-[#135858] focus-visible:ring-2 focus-visible:ring-[#135858]/30'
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
            className='inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#135858] px-6 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(19,88,88,0.2)] transition-colors hover:bg-[#0f4b4b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858] sm:col-span-2 lg:col-span-1 lg:w-auto'
          >
            <Search aria-hidden='true' className='size-4' />
            Show suppliers
          </button>
        </div>

        {hasFilters && (
          <div className='mt-3 flex flex-wrap items-center gap-2 border-t border-[#edf3f0] pt-3 text-xs'>
            <span className='font-semibold text-[#526b65]'>Filtering by:</span>
            {activeCategory && (
              <FilterChip
                label={activeCategory.name}
                href={buildHref({ city: citySlug, search })}
              />
            )}
            {activeCity && (
              <FilterChip
                label={activeCity.name}
                href={buildHref({ category: categorySlug, search })}
              />
            )}
            {search && (
              <FilterChip
                label={`Name: ${search}`}
                href={buildHref({ category: categorySlug, city: citySlug })}
              />
            )}
            <Link
              href='/suppliers'
              className='ml-auto font-semibold text-[#135858] underline-offset-4 hover:underline'
            >
              Clear all
            </Link>
          </div>
        )}
      </form>

      <div className='mt-7 flex flex-wrap items-end justify-between gap-3'>
        <div>
          <p className='text-[11px] font-bold tracking-[0.16em] text-[#38756a] uppercase'>
            Local businesses
          </p>
          <h2 className='mt-1 text-2xl font-bold tracking-tight text-[#102b2a]'>
            {heading}
          </h2>
        </div>
        <p
          aria-live='polite'
          className='inline-flex items-center rounded-full border border-[#d7e5df] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#36554f]'
        >
          {result.total} reviewed supplier{result.total === 1 ? '' : 's'}
        </p>
      </div>

      {result.suppliers.length === 0 ? (
        <section
          aria-labelledby='no-suppliers-heading'
          className='mt-5 rounded-2xl border border-dashed border-[#c9dbd4] bg-white px-5 py-14 text-center'
        >
          <span className='mx-auto grid size-14 place-items-center rounded-2xl bg-[#eef5f2] text-[#135858]'>
            <Store aria-hidden='true' className='size-7' />
          </span>
          <h2
            id='no-suppliers-heading'
            className='mt-4 text-xl font-bold text-[#102b2a]'
          >
            No suppliers match this search yet
          </h2>
          <p className='mx-auto mt-2 max-w-md text-sm leading-6 text-[#627873]'>
            Only active, approved, and reviewed suppliers appear here. Try a
            different service or area, or browse everything.
          </p>
          <Link
            href='/suppliers'
            className='mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
          >
            Browse all suppliers
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
        </section>
      ) : (
        <ul className='mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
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
            const areas = supplier.serviceAreas
              .map((item) => item.city.name)
              .join(', ');

            return (
              <li key={supplier.id} className='flex'>
                <article className='group relative flex w-full flex-col overflow-hidden rounded-2xl border border-[#dce8e3] bg-white shadow-[0_4px_16px_rgba(16,54,49,0.05)] transition duration-200 focus-within:ring-2 focus-within:ring-[#135858] focus-within:ring-offset-2 focus-within:ring-offset-[#f4f8f6] hover:-translate-y-0.5 hover:border-[#b9d3cb] hover:shadow-[0_14px_32px_rgba(16,54,49,0.12)]'>
                  <div className='relative aspect-[16/10] bg-gradient-to-br from-[#dcefe9] via-[#f2f8f5] to-[#cfe4dc]'>
                    <div className='absolute inset-0 overflow-hidden'>
                      {cover ? (
                        <Image
                          src={`/api/media/${cover.id}`}
                          alt={
                            cover.altText ?? `${supplier.businessName} cover`
                          }
                          fill
                          sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                          className='object-cover transition-transform duration-500 group-hover:scale-[1.04]'
                        />
                      ) : (
                        <div className='absolute inset-0 flex flex-col items-center justify-center gap-2'>
                          <span className='grid size-16 place-items-center rounded-2xl border border-white/80 bg-white/85 text-xl font-bold tracking-tight text-[#135858] shadow-sm'>
                            {initials || <Store className='size-7' />}
                          </span>
                          <span className='text-xs font-semibold text-[#52716a]'>
                            Local business
                          </span>
                        </div>
                      )}

                      <span className='absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#276a4b] shadow-sm'>
                        <BadgeCheck aria-hidden='true' className='size-3.5' />
                        Reviewed
                      </span>
                    </div>

                    {logo && (
                      <span className='absolute bottom-0 left-4 z-10 grid size-12 translate-y-1/2 place-items-center overflow-hidden rounded-xl border border-white bg-white p-1 shadow-md'>
                        <Image
                          src={`/api/media/${logo.id}`}
                          alt=''
                          width={48}
                          height={48}
                          className='size-full object-contain'
                        />
                      </span>
                    )}
                  </div>

                  <div
                    className={`flex flex-1 flex-col p-5 ${logo ? 'pt-7' : ''}`}
                  >
                    <h3 className='line-clamp-1 text-lg font-bold tracking-tight text-[#142f2b]'>
                      <Link
                        href={`/b/${supplier.slug}`}
                        className='outline-none after:absolute after:inset-0 after:content-[""]'
                      >
                        {supplier.businessName}
                      </Link>
                    </h3>

                    {supplier.tagline && (
                      <p className='mt-1.5 line-clamp-2 text-sm leading-5 text-[#657872]'>
                        {supplier.tagline}
                      </p>
                    )}

                    {areas && (
                      <p className='mt-3 flex items-center gap-1.5 text-sm text-[#526b65]'>
                        <MapPin
                          aria-hidden='true'
                          className='size-4 shrink-0 text-[#135858]'
                        />
                        <span className='line-clamp-1'>{areas}</span>
                      </p>
                    )}

                    {supplier.categories.length > 0 && (
                      <div className='mt-3 flex flex-wrap gap-1.5'>
                        {supplier.categories.slice(0, 2).map((item) => (
                          <span
                            key={item.category.slug}
                            className='rounded-full bg-[#eef5f2] px-2.5 py-1 text-[11px] font-semibold text-[#315850]'
                          >
                            {item.category.name}
                          </span>
                        ))}
                        {supplier.categories.length > 2 && (
                          <span className='rounded-full bg-[#eef5f2] px-2.5 py-1 text-[11px] font-semibold text-[#315850]'>
                            +{supplier.categories.length - 2} more
                          </span>
                        )}
                      </div>
                    )}

                    <span className='mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-[#135858]'>
                      View profile
                      <ArrowRight
                        aria-hidden='true'
                        className='size-4 transition-transform group-hover:translate-x-1'
                      />
                    </span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {result.pageCount > 1 && (
        <nav
          aria-label='Pagination'
          className='mt-8 flex items-center justify-between gap-3'
        >
          <PageLink
            href={buildHref({
              category: categorySlug,
              city: citySlug,
              search,
              page: currentPage - 1
            })}
            disabled={currentPage <= 1}
            rel='prev'
          >
            <ChevronLeft aria-hidden='true' className='size-4' />
            Previous
          </PageLink>
          <p className='text-sm font-medium text-[#526b65]'>
            Page <span className='font-bold text-[#102b2a]'>{currentPage}</span>{' '}
            of {result.pageCount}
          </p>
          <PageLink
            href={buildHref({
              category: categorySlug,
              city: citySlug,
              search,
              page: currentPage + 1
            })}
            disabled={currentPage >= result.pageCount}
            rel='next'
          >
            Next
            <ChevronRight aria-hidden='true' className='size-4' />
          </PageLink>
        </nav>
      )}

      <section className='mt-12 overflow-hidden rounded-3xl bg-[#135858] text-white'>
        <div className='relative flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-white/10 blur-2xl'
          />
          <div className='relative'>
            <p className='text-[11px] font-bold tracking-[0.16em] text-[#a9d7c9] uppercase'>
              For local businesses
            </p>
            <h2 className='mt-2 text-xl font-bold tracking-tight sm:text-2xl'>
              Want customers to discover your business?
            </h2>
            <p className='mt-1 max-w-lg text-sm leading-6 text-[#d4e9e2]'>
              Create a profile and submit it for review. Once approved, it
              appears in this directory.
            </p>
          </div>
          <Link
            href='/supplier/join'
            className='relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#135858] transition-colors hover:bg-[#e9f4f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
          >
            List your business
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
        </div>
      </section>
    </>
  );
}

function DirectoryFallback() {
  return (
    <div aria-busy='true' className='relative z-10'>
      <div className='-mt-6 rounded-2xl border border-[#e1ebe7] bg-white p-4 shadow-[0_14px_36px_rgba(16,54,49,0.1)] sm:-mt-7 sm:p-5'>
        <p className='sr-only' role='status'>
          Loading supplier directory…
        </p>
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]'>
          <div className='h-12 animate-pulse rounded-xl bg-[#edf4f1]' />
          <div className='h-12 animate-pulse rounded-xl bg-[#edf4f1]' />
          <div className='h-12 w-full animate-pulse rounded-xl bg-[#d9e8e2] sm:col-span-2 lg:col-span-1 lg:w-40' />
        </div>
      </div>
      <div className='mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            aria-hidden='true'
            className='overflow-hidden rounded-2xl border border-[#e1ebe7] bg-white'
          >
            <div className='aspect-[16/10] animate-pulse bg-[#edf4f1]' />
            <div className='space-y-3 p-5'>
              <div className='h-5 w-2/3 animate-pulse rounded bg-[#edf4f1]' />
              <div className='h-4 w-full animate-pulse rounded bg-[#edf4f1]' />
              <div className='h-4 w-1/2 animate-pulse rounded bg-[#edf4f1]' />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterChip({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      aria-label={`Remove filter ${label}`}
      className='inline-flex items-center gap-1 rounded-full border border-[#cfe0da] bg-[#eef5f2] py-1 pr-2 pl-3 font-semibold text-[#135858] transition-colors hover:bg-[#dfece7]'
    >
      {label}
      <X aria-hidden='true' className='size-3.5' />
    </Link>
  );
}

function PageLink({
  href,
  disabled,
  rel,
  children
}: {
  href: string;
  disabled: boolean;
  rel: 'prev' | 'next';
  children: ReactNode;
}) {
  const base =
    'inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors';
  if (disabled) {
    return (
      <span
        aria-disabled='true'
        className={`${base} cursor-not-allowed border-[#e1ebe7] bg-white/60 text-[#9fb3ad]`}
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      rel={rel}
      className={`${base} border-[#cfe0da] bg-white text-[#135858] hover:border-[#135858] hover:bg-[#f0f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135858]`}
    >
      {children}
    </Link>
  );
}

function buildHeading(category?: string, city?: string) {
  if (category && city) return `${category} in ${city}`;
  if (category) return `${category} providers`;
  if (city) return `Suppliers in ${city}`;
  return 'All suppliers';
}

function buildHref(params: {
  category?: string;
  city?: string;
  search?: string;
  page?: number;
}) {
  const search = new URLSearchParams();
  if (params.category) search.set('category', params.category);
  if (params.city) search.set('city', params.city);
  if (params.search) search.set('search', params.search);
  if (params.page && params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `/suppliers?${query}` : '/suppliers';
}

function first(value: string | undefined) {
  return value || undefined;
}
