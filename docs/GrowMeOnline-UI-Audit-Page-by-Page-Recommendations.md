# GrowMeOnline UI Audit: Page-by-Page Recommendations

**Site:** https://gmo-app.vercel.app
**Audited:** 7 December 2026
**Pages reviewed:** Home, /suppliers (with filters and page 2), 5 supplier profiles (/b/...), /supplier/join, /signup, /request, /blog, 4 blog articles. /login returned no content.
**Method:** I read each page's rendered content, its structure and its metadata. I did not check colours or pixel spacing. Send desktop and mobile screenshots for a visual pass.

## Summary

The design system is consistent and calm, and it builds trust. The biggest problems are not visual. They are **dead ends and broken signals**. Every "Start an enquiry" button leads to a page that says intake is closed. The directory count doesn't match the cards shown. Supplier profiles all look the same because they use one shared illustration. Sitemap URLs with a double slash fail to load. Fix those 4 things before any restyling, because they decide whether a visitor trusts the marketplace.

| Priority | Issue | Page | Effort |
|---|---|---|---|
| 1 | Enquiry CTAs lead to a closed intake page | Profiles, Home, /request | Low |
| 2 | Result count doesn't match the cards shown | /suppliers | Low |
| 3 | Sitemap URLs with `//` fail to load | All (SEO) | Low |
| 4 | Profiles have no business name H1 and use a generic illustration | /b/[slug] | Medium |
| 5 | Pricing section shows no price amounts | Home | Low |
| 6 | Duplicate or wrong page titles | Join, Blog, Signup | Low |
| 7 | Homepage is long and repeats itself | Home | Medium |
| 8 | Test-quality supplier data is live | /suppliers, /b/[slug] | Low |

## Site-wide issues

### 1. Broken sitemap URLs
Your sitemap lists URLs like `https://gmo-app.vercel.app//suppliers` and `//blog/...`. Every one of them loads as "This page couldn't load". Google will crawl these broken URLs. The OG images for blog posts also use `//blog-profile.jpg`. The cause is almost certainly a base URL with a trailing slash joined to a path that starts with `/`.

```ts
// lib/site-url.ts
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://gmo-app.vercel.app').replace(/\/+$/, '');
export const absoluteUrl = (path: string) => new URL(path, SITE_URL + '/').toString();

// app/sitemap.ts → use absoluteUrl('/suppliers') everywhere
// app/layout.tsx → metadataBase: new URL(SITE_URL)
```

Also add a redirect so any `//path` URL that is already indexed points to `/path`.

### 2. Page titles
- Join page: "List your business | GrowMeOnline | GrowMeOnline" (brand appears twice)
- Blog posts: "Title | GrowMeOnline Blog | GrowMeOnline"
- Signup: shows the homepage title instead of its own

Set the template once in the root layout, and don't add the brand name in individual pages:

```ts
// app/layout.tsx
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: '%s | GrowMeOnline', default: 'GrowMeOnline: Find trusted local service providers' }
};
// app/supplier/join/page.tsx → title: 'List your business'
// app/signup/page.tsx → title: 'Create your account'
// app/blog/[slug]/page.tsx → title: post.title
```

### 3. One honest "pilot status" pattern
The site tells visitors the same thing in many ways: "pilot", "controlled pilot", "intake temporarily closed", "reviewed during staffed hours", "does not guarantee…". It appears in 6+ places, often in the middle of the content. Make one reusable `PilotNotice` component: a slim banner at the top of the site plus one line next to each enquiry CTA. Remove the other repeats.

### 4. Footer and navigation
I found no footer links (Terms, Privacy, Contact, Blog, For suppliers) and no main navigation on the homepage. Add:
- **Header:** Find suppliers · How it works · Pricing · Blog · Sign in · List your business (button)
- **Footer:** 4 columns (Customers, Suppliers, Company, Legal), service area line "Johannesburg & Pretoria pilot", copyright

## Home (/)

**What works:** clear dual audience, a "How it works" section with 2 journeys, and plain-language pricing with a no-commission message.

**Issues and fixes:**

1. **No hero CTA was visible in the page text.** The hero has a headline, a subhead and 3 trust bullets, but I found no button label. Add 2 buttons: primary "Find a supplier" → /suppliers and secondary "List your business" → /supplier/join.
2. **Hero bullet 3 is confusing:** "Create a client account to manage your profile and enquiries" reads like account admin, not a benefit. Replace it with "No commission. Contact goes straight to the supplier."
3. **Too many sections say the same thing.** "Built for trust and clarity", "How it works", "Built for both sides of the deal" and "About" all repeat verified + local + enquiries. Recommended order:
   - Hero (with search: Service + Area dropdowns, the same as the directory)
   - Category tiles (Plumbing, Electrical, Handyman) with live supplier counts
   - How it works (the 2 journeys as tabs or side by side)
   - Featured suppliers (3 cards from the directory)
   - Pricing (suppliers)
   - FAQ (6 questions: what "verified" means, cost, areas, response time, privacy, intake status)
   - Final CTA band + footer
   Delete "Built for both sides" and merge "About" into the FAQ.
4. **The pricing cards show no amounts.** "Supplier Annual / Verified listing / year" and "Save R1,200" render without a price. Either the value is empty or it isn't rendering. Show R X/month and R Y/year clearly, with the saving as a badge on the annual card.
5. **Contradictions in the copy:**
   - "Send an enquiry in under a minute" and "Check availability", while intake is closed
   - "No fuss, no middleman" next to "The GrowMeOnline team reviews and forwards your enquiry"
   - "Ready-to-buy customers" next to "does not guarantee a supplier, appointment or outcome"
   Change these to "Enquiries open soon" and "We review every request so suppliers get real jobs, not spam."
6. **The stats strip hurts trust right now.** "5 Verified suppliers" signals an empty marketplace. Until you have 50+, swap it for "0% commission · First 5 enquiries free · Profiles reviewed by a person".

## Supplier directory (/suppliers)

**Data bug (fix first):** the unfiltered view says "5 verified suppliers" but renders 2 cards (Best plumbers, DAF). `?category=plumbing` says "4 verified suppliers" but renders 1. `?page=2` shows the empty state. ABC Plumbers, Newbie plumber and Pro Plumbers have live profiles but don't appear. Your `count` query and your `findMany` query use different `where` clauses. Build one `where` object and pass it to both:

```ts
const where: Prisma.SupplierWhereInput = {
  status: 'ACTIVE',
  approvalStatus: 'APPROVED',
  verified: true,
  ...(categorySlug && { categories: { some: { category: { slug: categorySlug } } } }),
  ...(citySlug && { serviceAreas: { some: { city: { slug: citySlug } } } })
};
const [total, suppliers] = await prisma.$transaction([
  prisma.supplier.count({ where }),
  prisma.supplier.findMany({ where, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { /* … */ } })
]);
```

Field names are assumed. Match them to your schema. If the profiles that are hidden from the directory are hidden on purpose (for example because they aren't indexable), then their /b/ pages should return 404 too.

**UI improvements:**
1. **The hero is too big for 5 results.** With this few suppliers, cut the hero to a heading row plus the filter bar, so the cards show on the first screen.
2. **Category quick-links** above the results: chips for Plumbing (4) · Electrical (1) · All. One tap is faster than a dropdown on mobile.
3. **Cards:** show "Serves: Pretoria" and the primary category as the first line, then the tagline. Hide the tagline when it equals the slug (DAF shows "daf-electrical").
4. **Empty state on a valid page number:** if `page > totalPages`, redirect to the last page instead of showing "No suppliers match".
5. **Low-supply state:** when there are fewer than 6 results, add a card at the end: "Not finding what you need? Tell us what you're looking for", linking to a notify-me form. This collects demand data while intake is closed.

## Supplier profiles (/b/[slug])

This page matters most for conversion, and right now it's the weakest.

1. **No business name heading.** The hero shows "Verified local provider", then the tagline ("we are literally the best plumbers"), then the category. The name only appears lower down in "About Best plumbers". Make the business name the H1 and put the tagline under it.
2. **Every profile uses the same marketplace illustration.** Use the supplier's cover photo, or a logo/initials block on the brand gradient (the same fallback as the directory cards). The current approach makes 5 different businesses look identical.
3. **Two-column layout on desktop:**
   - Left (2/3): name, tagline, category, areas → About → Services → Photos (up to 6, per your pricing) → Service areas list
   - Right (1/3), sticky: enquiry card with business name, "Verified" badge, areas, a primary CTA and the one-line pilot notice
   - Mobile: the same content stacked, plus a fixed bottom bar with the CTA
4. **Hide empty sections.** 4 of 5 profiles show "View the listed service categories above or send an enquiry to describe what you need" under Services. If there are no services, don't render the section.
5. **Move the disclaimer** ("GrowMeOnline reviews service requests…") out of the hero and next to the CTA, in smaller type.
6. **The CTA is a dead end.** "Start an enquiry" goes to /request, which says intake is closed. Until intake opens, label the button "Get notified when enquiries open" and collect an email, or keep the label and show an inline closed-intake message with a notify field. Don't send people to a page that only says no.
7. **Breadcrumb:** replace "Browse local suppliers" with "Suppliers › Plumbing › Best plumbers", using links that keep the filter.
8. **Add trust detail suppliers can fill in:** years operating, hours, languages, response time. Show nothing when a field is empty.

## Request (/request)

Right now it's a full page that says "Enquiry intake is temporarily closed" with no next step.
- Add a notify form (email + service + area, 3 fields) with the button "Notify me when it opens"
- Add 2 secondary links: "Browse suppliers" and "Own a business? List it free"
- When a supplier was passed in (`?supplier=plumbing-best`), show their name: "Enquiries to Best plumbers open soon"
- Change the back link "← GrowMeOnline" to "← Back to Best plumbers" when you know where the visitor came from

## List your business (/supplier/join)

**What works:** the 3-step explanation before the form, and the clear "private until approved" message.

1. **Layout:** on desktop, put the steps on the left and the account form on the right, so the form sits above the fold. On mobile, put the form first and collapse the steps into an accordion under it.
2. **Add the offer next to the form:** "Free to list · First 5 enquiries free · 0% commission". This is your strongest hook and it isn't on this page.
3. **Remove jargon:** "Approval, verification, and public indexing are separate checks" → "We review every profile before it goes live, usually within [X] working days." Use your real turnaround.
4. **Form fields:** I couldn't read any field labels on this page (signup shows them). If the inputs only use placeholders, add visible labels and show the password rules up front.
5. Make sure "Terms of Service" and "Privacy Policy" are real links to real pages.

## Signup (/signup)

1. Set its own title (see Site-wide issue 2).
2. "Manage your client profile and enquiries" → "Create a customer account to save suppliers and track your enquiries." Customers don't think of themselves as "clients" with a "profile".
3. Since intake is closed, explain why a customer should sign up now ("Be first to send enquiries when we open"), or point customers to the notify form instead.
4. Add a visible link to /supplier/join: "Are you a business? List it here."

## Login (/login)

The page returned no readable content to me. Check it loads without JavaScript errors and that it isn't redirecting in a loop. Match its layout to signup: the same card width and logo placement, plus "Forgot password?" under the password field.

## Blog (/blog and articles)

**What works:** good category filters, honest and useful articles, and an end CTA on each post.

1. **Inconsistent meta line:** the "All" view shows "15 Nov 2026  2 min read" with no separator, while filtered views show "06 Nov 2026 · 2 min read". Use the same component in both.
2. **Featured post:** show the newest post as a wide card above the grid.
3. **Article header:** in the page text, the article seems to start straight at the first H2 ("Clarity beats clever wording"). Check that the H1 title, date, reading time and category chip all render above the hero image.
4. **Make the CTA match the reader:** supplier posts end with "Ready to grow your business?" (good). The customer post should end with "Find a supplier", and it does. Keep this rule for new posts.
5. **Readability:** cap article width at about 68 characters (`max-w-[68ch]`), use 18px body text on desktop, and style checklists as real check-icon lists instead of plain bullets.
6. Add "Related articles" (2 cards from the same category) above the footer.

## Content and data quality

The live directory shows test data: taglines like "im new", "we do plumbing" and "daf-electrical", a business called "DAF", and the slug "electical-powers-to-homes" (typo). Real visitors will judge the marketplace by these. Either:
- unpublish the test suppliers and seed 6-10 realistic pilot profiles you have permission to show, or
- add review checks that block approval when the tagline is under 20 characters, equals the slug, or the description is under 80 characters.

## Quick wins (under 1 hour each)

1. Fix the title template and the `//` sitemap URLs.
2. Share one `where` clause between count and list in `listPublicSuppliers`.
3. Hide empty Services sections and taglines that equal the slug on profiles.
4. Relabel enquiry CTAs to "Get notified when enquiries open".
5. Render the pricing amounts and replace the "5 Verified suppliers" stat.

## A/B tests once traffic exists

- **Profile CTA:** "Start an enquiry" vs "Ask [Business name] a question". Measure click-through to the request form.
- **Join page:** steps-left/form-right layout vs form-first. Measure account creation rate.

## Next steps

| # | Action | Owner | When |
|---|---|---|---|
| 1 | Fix the count/list query mismatch and the `//` URLs | Dev | This week |
| 2 | Replace the closed-intake dead ends with a notify form | Dev + copy | This week |
| 3 | Rebuild the profile page (H1, cover/initials, 2-column, sticky CTA) | Dev | Next sprint |
| 4 | Restructure the homepage to 7 sections, add nav + footer | Dev + copy | Next sprint |
| 5 | Clean the test supplier data and add approval checks | Ops | Before public launch |
| 6 | Send desktop + mobile screenshots for a visual (colour, spacing, type) review | You | Any time |