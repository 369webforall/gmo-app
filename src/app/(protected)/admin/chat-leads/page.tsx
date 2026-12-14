import { AdminGate } from '@/components/admin/auth-gate';
import { listAdminChatLeads } from '@/server/admin/chat-leads';
import Link from 'next/link';

export default function ChatLeadsPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  return (
    <AdminGate>
      <ChatLeads searchParams={searchParams} />
    </AdminGate>
  );
}

async function ChatLeads({
  searchParams
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;
  const parsedPage = Number(rawPage);
  const requestedPage =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const { leads, total, page, pageCount } =
    await listAdminChatLeads(requestedPage);
  return (
    <main className='flex flex-1 flex-col gap-6 p-4 md:p-6'>
      <header>
        <h1 className='text-2xl font-semibold'>Chat leads</h1>
        <p className='text-muted-foreground mt-1 text-sm'>
          Unverified chat details, shown for up to five days after activity.{' '}
          {total} leads.
        </p>
      </header>
      {leads.length === 0 ? (
        <p>No chat leads.</p>
      ) : (
        <div className='grid gap-3'>
          {leads.map((lead) => (
            <article key={lead.id} className='rounded-xl border p-4 text-sm'>
              <h2 className='font-semibold'>
                {lead.name || 'Unnamed visitor'} ·{' '}
                {lead.visitorType.replaceAll('_', ' ')}
              </h2>
              <p>
                {lead.email || 'No email'} · {lead.phone || 'No phone'}
              </p>
              {lead.companyOrBusiness && (
                <p>Business: {lead.companyOrBusiness}</p>
              )}
              <nav
                aria-label='Chat lead pages'
                className='flex items-center gap-4 text-sm'
              >
                {page > 1 && (
                  <Link
                    href={`/admin/chat-leads?page=${page - 1}`}
                    className='underline'
                  >
                    Previous
                  </Link>
                )}
                <span>
                  Page {page} of {pageCount}
                </span>
                {page < pageCount && (
                  <Link
                    href={`/admin/chat-leads?page=${page + 1}`}
                    className='underline'
                  >
                    Next
                  </Link>
                )}
              </nav>
              {lead.interest && <p>Interest: {lead.interest}</p>}
              {lead.budgetOrScale && (
                <p>Budget or scale: {lead.budgetOrScale}</p>
              )}
              {lead.summary && <p className='mt-2'>{lead.summary}</p>}
              <p>
                Follow-up consent:{' '}
                {lead.contactConsentAt
                  ? `confirmed ${lead.contactConsentAt.toISOString()}`
                  : 'not confirmed through the contact form'}
              </p>
              <p className='text-muted-foreground mt-2 text-xs'>
                ID: {lead.id} · {lead.status} · {lead.createdAt.toISOString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
