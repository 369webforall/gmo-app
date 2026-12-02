import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BadgeCheck, MapPin } from 'lucide-react';
import { getPublicSupplier, getPublicSupplierForLegacySlug } from '@/server/public-suppliers';
import { SITE_URL } from '@/lib/constants';

type RouteParams = Promise<{ slug: string }>;

export async function generateMetadata({
  params
}: {
  params: RouteParams;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const supplier = await getPublicSupplier(slug);
  if (!supplier) {
    const canonicalSlug = await getPublicSupplierForLegacySlug(slug);
    if (canonicalSlug) permanentRedirect(`/b/${canonicalSlug}`);
    return { title: 'Supplier not found', robots: { index: false, follow: false } };
  }

  const canonical = `${SITE_URL}/b/${supplier.slug}`;
  const socialImage =
    supplier.mediaAssets.find((asset) => asset.purpose === 'COVER') ??
    supplier.mediaAssets.find((asset) => asset.purpose === 'LOGO');
  const fullDescription =
    supplier.tagline ??
    supplier.description ??
    `View ${supplier.businessName}'s services and send a reviewed enquiry.`;
  const description =
    fullDescription.length > 160
      ? `${fullDescription.slice(0, 157).trimEnd()}...`
      : fullDescription;

  return {
    title: `${supplier.businessName} - local service provider`,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      title: supplier.businessName,
      description,
      url: canonical,
      ...(socialImage
        ? {
            images: [
              {
                url: `${SITE_URL}/api/media/${socialImage.id}`,
                width: socialImage.width ?? undefined,
                height: socialImage.height ?? undefined,
                alt: socialImage.altText ?? supplier.businessName
              }
            ]
          }
        : {})
    }
  };
}

export default function SupplierProfilePage({
  params
}: {
  params: RouteParams;
}) {
  return (
    <Suspense fallback={<div className='min-h-screen bg-background px-5 py-12' />}>
      <SupplierProfile params={params} />
    </Suspense>
  );
}

async function SupplierProfile({ params }: { params: RouteParams }) {
  await connection();
  const { slug } = await params;
  const supplier = await getPublicSupplier(slug);
  if (!supplier) {
    const canonicalSlug = await getPublicSupplierForLegacySlug(slug);
    if (canonicalSlug) permanentRedirect(`/b/${canonicalSlug}`);
    notFound();
  }
  const logo = supplier.mediaAssets.find((asset) => asset.purpose === 'LOGO');
  const cover = supplier.mediaAssets.find((asset) => asset.purpose === 'COVER');
  const gallery = supplier.mediaAssets.filter(
    (asset) => asset.purpose === 'GALLERY'
  );

  const hasCover = Boolean(cover);
  const requestUrl = `/request?supplier=${encodeURIComponent(supplier.slug)}`;

  return (
    <main className='min-h-screen bg-[#f4f8f7] px-5 py-8 text-[#102b2a] sm:px-8 sm:py-12'>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ProfessionalService',
            name: supplier.businessName,
            description: supplier.description ?? supplier.tagline ?? undefined,
            url: `${SITE_URL}/b/${supplier.slug}`,
            ...(supplier.phone ? { telephone: supplier.phone } : {}),
            ...(supplier.email ? { email: supplier.email } : {}),
            areaServed: supplier.serviceAreas.map((item) => ({
              '@type': 'City',
              name: item.city.name,
              containedInPlace: {
                '@type': 'AdministrativeArea',
                name: item.city.province.name
              }
            })),
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Services',
              itemListElement: supplier.categories.map((item) => ({
                '@type': 'Offer',
                itemOffered: {
                  '@type': 'Service',
                  name: item.category.name
                }
              }))
            }
          }).replaceAll('<', '\\u003c')
        }}
      />
      <div className='mx-auto max-w-6xl'>
        <Link
          href='/suppliers'
          className='inline-flex items-center gap-2 text-sm font-semibold text-[#42615e] transition-colors hover:text-[#135858]'
        >
          <span aria-hidden='true'>←</span> Browse local suppliers
        </Link>

        <header
          className={`relative isolate mt-5 flex flex-col justify-end overflow-hidden rounded-[28px] border border-[#dce8e4] p-5 shadow-[0_20px_55px_rgba(16,54,49,0.12)] sm:rounded-[36px] sm:p-9 lg:p-12 ${
            hasCover
              ? 'min-h-[390px] bg-[#163a35] sm:min-h-[470px]'
              : 'min-h-[340px] bg-gradient-to-br from-[#e1f1ec] via-[#f7faf8] to-[#cfe6df] sm:min-h-[390px] lg:min-h-[420px]'
          }`}
        >
          {cover && (
            <div className='absolute inset-0 -z-10'>
              <Image
                src={`/api/media/${cover.id}`}
                alt={cover.altText ?? `${supplier.businessName} cover photo`}
                fill
                loading='eager'
                sizes='(max-width: 768px) 100vw, 1152px'
                className='object-cover'
              />
              <div
                aria-hidden='true'
                className='absolute inset-0 bg-gradient-to-t from-[#092522]/95 via-[#092522]/55 to-[#092522]/10'
              />
            </div>
          )}
          {!hasCover && (
            <>
              <div
                aria-hidden='true'
                className='absolute -top-20 -right-12 -z-10 size-72 rounded-full bg-[#b9ddd2]/60 blur-3xl'
              />
              <figure className='absolute top-1/2 right-7 hidden w-[38%] -translate-y-1/2 rounded-3xl border border-white/80 bg-white/80 p-2 shadow-[0_18px_40px_rgba(16,54,49,0.12)] lg:block'>
                <div className='relative aspect-[1.9] overflow-hidden rounded-2xl'>
                  <Image
                    src='/growmeonline-marketplace-illustration.png'
                    alt='Illustration of customers and local businesses connecting through GrowMeOnline'
                    fill
                    loading='eager'
                    sizes='(max-width: 1280px) 38vw, 440px'
                    className='object-cover'
                  />
                </div>
                <figcaption className='px-2 pt-2 text-center text-[11px] leading-4 text-[#627873]'>
                  GrowMeOnline marketplace illustration
                </figcaption>
              </figure>
            </>
          )}

          <div
            className={`relative ${
              hasCover ? 'max-w-4xl' : 'max-w-4xl lg:max-w-[58%]'
            }`}
          >
            <p
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wide uppercase ${
                hasCover
                  ? 'border border-white/25 bg-white/15 text-white backdrop-blur'
                  : 'border border-[#c7dfd7] bg-white/80 text-[#135858]'
              }`}
            >
              <BadgeCheck aria-hidden='true' className='size-4' />
              Verified local provider
            </p>

            <div className='mt-5 flex items-center gap-4 sm:gap-5'>
              {logo && (
                <div className='grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/80 bg-white p-2 shadow-lg sm:size-24 sm:rounded-3xl'>
                  <Image
                    src={`/api/media/${logo.id}`}
                    alt={logo.altText ?? `${supplier.businessName} logo`}
                    width={96}
                    height={96}
                    className='size-full object-contain'
                  />
                </div>
              )}
              <div>
                <h1
                  className={`text-4xl leading-[1.05] font-bold tracking-[-0.04em] text-balance sm:text-5xl lg:text-6xl ${
                    hasCover ? 'text-white' : 'text-[#102b2a]'
                  }`}
                >
                  {supplier.businessName}
                </h1>
                {supplier.tagline && (
                  <p
                    className={`mt-3 max-w-2xl text-base leading-7 sm:text-xl sm:leading-8 ${
                      hasCover ? 'text-white/90' : 'text-[#45615d]'
                    }`}
                  >
                    {supplier.tagline}
                  </p>
                )}
              </div>
            </div>

            <div className='mt-5 flex flex-wrap gap-2'>
              {supplier.categories.map((item) => (
                <span
                  key={item.category.id}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm ${
                    hasCover
                      ? 'border border-white/20 bg-white/15 text-white backdrop-blur'
                      : 'border border-[#c8ded8] bg-white/80 text-[#254744]'
                  }`}
                >
                  {item.category.name}
                  {item.isPrimary ? ' · Primary service' : ''}
                </span>
              ))}
              {supplier.serviceAreas.map((item) => (
                <span
                  key={item.city.id}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm ${
                    hasCover
                      ? 'border border-white/20 bg-black/20 text-white backdrop-blur'
                      : 'border border-[#c8ded8] bg-white/80 text-[#254744]'
                  }`}
                >
                  <MapPin aria-hidden='true' className='size-3.5' />
                  {item.city.name}
                </span>
              ))}
            </div>

            <div className='mt-7 flex flex-wrap items-center gap-3'>
              <Link
                href={requestUrl}
                className='inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#135858] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(5,35,31,0.24)] transition-colors hover:bg-[#0f4b4b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6'
              >
                Request this supplier
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
              {supplier.website && (
                <a
                  href={supplier.website}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`inline-flex h-12 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition-colors ${
                    hasCover
                      ? 'border-white/40 bg-white/10 text-white hover:bg-white/20'
                      : 'border-[#b9d1ca] bg-white/70 text-[#254744] hover:bg-white'
                  }`}
                >
                  Visit website
                </a>
              )}
            </div>
          </div>
        </header>

        <p className='mt-3 px-1 text-xs leading-5 text-[#627873]'>
          GrowMeOnline reviews service requests before making an introduction.
          A request does not guarantee availability or an appointment.
        </p>

        <div className='mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.8fr)]'>
          <div className='space-y-5'>
            {supplier.description && (
              <section className='rounded-3xl border border-[#e0eae6] bg-white p-6 shadow-[0_4px_18px_rgba(16,54,49,0.04)] sm:p-8'>
                <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
                  About the business
                </p>
                <h2 className='mt-2 text-2xl font-bold tracking-tight text-[#102b2a] sm:text-3xl'>
                  About {supplier.businessName}
                </h2>
                <p className='mt-4 max-w-3xl text-sm leading-7 text-[#526963] sm:text-base sm:leading-8'>
                  {supplier.description}
                </p>
              </section>
            )}

            <section className='rounded-3xl border border-[#e0eae6] bg-white p-6 shadow-[0_4px_18px_rgba(16,54,49,0.04)] sm:p-8'>
              <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
                Services
              </p>
              <h2 className='mt-2 text-2xl font-bold tracking-tight text-[#102b2a]'>
                Services from {supplier.businessName}
              </h2>
              {supplier.offerings.length > 0 ? (
                <ul className='mt-5 grid gap-3 sm:grid-cols-2'>
                  {supplier.offerings.map((offering) => (
                    <li
                      key={offering.id}
                      className='rounded-2xl border border-[#e4eeea] bg-[#f8fbf9] p-4'
                    >
                      <h3 className='font-semibold text-[#173c37]'>
                        {offering.name}
                      </h3>
                      {offering.description && (
                        <p className='mt-2 text-sm leading-6 text-[#627873]'>
                          {offering.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='mt-3 text-sm leading-6 text-[#627873]'>
                  View the listed service categories above or send an enquiry
                  to describe what you need.
                </p>
              )}
              <Link
                href={requestUrl}
                className='mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#135858] hover:underline'
              >
                Ask about a service
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
            </section>
          </div>

          <aside className='space-y-5'>
            <section className='rounded-3xl border border-[#d3e5df] bg-[#eaf4f1] p-6 sm:p-7'>
              <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
                Service area
              </p>
              <h2 className='mt-2 text-xl font-bold tracking-tight text-[#102b2a]'>
                Working in your area
              </h2>
              <ul className='mt-4 space-y-3'>
                {supplier.serviceAreas.map((item) => (
                  <li
                    key={item.city.id}
                    className='flex items-start gap-3 rounded-xl bg-white/80 px-4 py-3 text-sm font-medium text-[#254744]'
                  >
                    <MapPin
                      aria-hidden='true'
                      className='mt-0.5 size-4 shrink-0 text-[#135858]'
                    />
                    <span>
                      {item.city.name}, {item.city.province.name}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className='rounded-3xl border border-[#e0eae6] bg-white p-6 shadow-[0_4px_18px_rgba(16,54,49,0.04)] sm:p-7'>
              <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
                Get in touch
              </p>
              <h2 className='mt-2 text-xl font-bold tracking-tight text-[#102b2a]'>
                Interested in this business?
              </h2>
              <p className='mt-2 text-sm leading-6 text-[#627873]'>
                Send a request through GrowMeOnline. The team reviews it before
                any introduction.
              </p>
              <Link
                href={requestUrl}
                className='mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#135858] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0f4b4b]'
              >
                Request this supplier
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>

              {supplier.contactName ||
              supplier.phone ||
              supplier.email ||
              supplier.website ? (
                <div className='mt-5 space-y-3 border-t border-[#e6eeeb] pt-5 text-sm'>
                  {supplier.contactName && (
                    <p className='font-medium text-[#254744]'>
                      Contact: {supplier.contactName}
                    </p>
                  )}
                  {supplier.phone && (
                    <p>
                      <span className='text-[#71837f]'>Phone </span>
                      <a
                        href={`tel:${supplier.phone}`}
                        className='font-semibold text-[#135858] hover:underline'
                      >
                        {supplier.phone}
                      </a>
                    </p>
                  )}
                  {supplier.email && (
                    <p className='break-words'>
                      <span className='text-[#71837f]'>Email </span>
                      <a
                        href={`mailto:${supplier.email}`}
                        className='font-semibold text-[#135858] hover:underline'
                      >
                        {supplier.email}
                      </a>
                    </p>
                  )}
                  {supplier.website && (
                    <a
                      href={supplier.website}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='inline-flex font-semibold text-[#135858] hover:underline'
                    >
                      Visit supplier website
                    </a>
                  )}
                </div>
              ) : (
                <p className='mt-4 border-t border-[#e6eeeb] pt-4 text-xs leading-5 text-[#71837f]'>
                  Direct contact details are not public. Use the enquiry button
                  to contact the business through GrowMeOnline.
                </p>
              )}
            </section>
          </aside>
        </div>

        {gallery.length > 0 && (
          <section className='mt-7 rounded-3xl border border-[#e0eae6] bg-white p-6 shadow-[0_4px_18px_rgba(16,54,49,0.04)] sm:p-8'>
            <div className='flex flex-col justify-between gap-2 sm:flex-row sm:items-end'>
              <div>
                <p className='text-xs font-bold tracking-[0.16em] text-[#38756a] uppercase'>
                  A look at the work
                </p>
                <h2 className='mt-2 text-2xl font-bold tracking-tight text-[#102b2a]'>
                  Business photos
                </h2>
              </div>
              <p className='text-sm text-[#71837f]'>
                Images shared by {supplier.businessName}
              </p>
            </div>
            <ul className='mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {gallery.map((image) => (
                <li
                  key={image.id}
                  className='group relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#e8f0ed]'
                >
                  <Image
                    src={`/api/media/${image.id}`}
                    alt={image.altText ?? `${supplier.businessName} photo`}
                    fill
                    sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                    className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className='mt-7 flex flex-col justify-between gap-5 rounded-3xl bg-[#123e39] p-6 text-white shadow-[0_16px_40px_rgba(16,54,49,0.16)] sm:flex-row sm:items-center sm:p-8'>
          <div>
            <p className='text-xs font-bold tracking-[0.16em] text-[#b8ddd2] uppercase'>
              Take the next step
            </p>
            <h2 className='mt-2 text-2xl font-bold tracking-tight sm:text-3xl'>
              Tell us what you need help with.
            </h2>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-white/75'>
              Submit an enquiry for {supplier.businessName}. GrowMeOnline
              reviews requests before making an introduction.
            </p>
          </div>
          <Link
            href={requestUrl}
            className='inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#123e39] transition-colors hover:bg-[#eaf4f1]'
          >
            Start an enquiry
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
        </section>
      </div>
    </main>
  );
}
