# GrowMeOnline UI Review & Step-by-Step Fix Plan

Site reviewed: https://gmo-app.vercel.app/ (review date: 8 December 2026)

**How this review was done:** I read the live content and structure of each page (home, suppliers directory, supplier profile, supplier sign-up, customer sign-up, request page, blog). I could not see pixel-level rendering (colours, spacing, fonts, mobile layout), so visual items are marked *“verify”* and should be checked in a browser or on a phone before work starts.

---

## 1. Summary

The site has a clear concept and a trustworthy tone. The biggest problems are not styling. They are:

1. **The core action is closed.** Customers cannot send an enquiry, yet nearly every page pushes them to “enquire”.
2. **Messages contradict each other** (national vs. two-city pilot, “verified” vs. “reviewed”, “no middleman” vs. team-forwarded enquiries).
3. **Test data is live** in Featured Suppliers and the directory (“im new”, “we plumb”, “daf-electrical”).
4. **Loading and placeholder states leak through** (“Loading articles…”, “Loading supplier directory…”, “Preparing the request options…”).
5. **Dead and inconsistent links** (Terms/Privacy “#”, “Categories” menu with no destination, anchors that break outside the home page).
6. **Supplier profiles are too thin** to build trust.

---

## 2. Page-by-page review

### 2.1 Home page ( / )

**What works**

- Clear headline and a hero search (service + area).
- Two-sided structure (customer / supplier) with “How it works” journeys.
- Pricing is transparent: R1,200/year or R200/month, first 5 enquiries free.
- Honest disclaimers (“does not guarantee a supplier, appointment or outcome”).

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| H1 | Top nav has 8 items plus a button. “Categories” has no link target in the page content. Anchors (#how-it-works, #pricing, #about, #blog, #contact-form) will break when clicked from other pages. | High |
| H2 | Hero shows 5+ competing actions: Find suppliers, Browse the full directory, List your business, Create a customer account, plus the nav button. No single primary action. | High |
| H3 | Primary customer action is closed, but copy still says “Send an enquiry straight from a supplier’s profile” and “Receive qualified customer leads”. | High |
| H4 | “Trusted by customers across the country” and “Join verified suppliers already growing…” overstate a pilot with a handful of suppliers in two cities. Footer says “verified South African suppliers, service providers, and product sellers” while the pilot is plumbing / electrical / handyman only. | High |
| H5 | Featured Suppliers show test content and identical initials-only avatars (BP, D, NP). Cards have no photo, rating or description. | High |
| H6 | “Every supplier is verified” vs. “profiles reviewed” vs. blog saying verification and approval are separate checks. Wording is inconsistent. | Medium |
| H7 | “No middleman” (About) conflicts with “The team reviews and forwards your enquiry” (How it works). | Medium |
| H8 | Pricing is shown prominently while enquiries are closed. Suppliers are asked to pay for leads that cannot yet be generated. | Medium |
| H9 | Blog section shows “Loading articles…” and one card renders as a long run-together block (image alt + category + title + excerpt + date). Verify layout. | Medium |
| H10 | Stats “5 free qualified leads” and “0% commission” appear detached at the very end of the content. Verify whether they are floating badges or a stray section. | Low |
| H11 | Contact form: the honeypot field “Company website” appears in page text (verify it is visually hidden). Subject label shows a doubled required marker (“\* \*”). | Medium |
| H12 | Hero illustration is requested at 3840px wide. Heavy for mobile. | Medium |
| H13 | Page is very long with 8 sections. Pricing, About and Contact all sit on the home page. | Low |

### 2.2 Suppliers directory ( /suppliers )

**What works**

- Clear intro, supplier count (“5 verified suppliers”), and a closing supplier CTA.

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| S1 | No search or filters on the directory, although the home page promises “Useful category and area filters”. | High |
| S2 | Test listings visible (“we are literally the best plumbers”, “im new”, “we plumb”). Descriptions are unedited and unprofessional. | High |
| S3 | Every card is tagged “Local business” plus “Verified”, so the two labels add no information. Avatars are initials only; no logo or photo. | Medium |
| S4 | “Loading supplier directory…” text shows before content. No skeleton cards. | Medium |
| S5 | Large hero illustration pushes the actual list down. The list is the point of this page. | Medium |
| S6 | Heading “All suppliers” under a “Find the right provider” H1 is redundant. No sort, no pagination plan for growth. | Low |
| S7 | Cards use “View profile” text on every row; there is no differentiator (services offered, response info, area detail). | Low |

### 2.3 Supplier profile ( /b/plumber )

**What works**

- Clear hierarchy: name, category, area, about, service area.
- Honest explanation that direct contact details are private.

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| P1 | Three CTAs to the same closed page (“View enquiry options”, in-body, and “Start an enquiry”) with three different labels. The closed message is repeated twice. | High |
| P2 | Very thin: no photos or gallery (pricing promises up to 6), no logo, no list of services, no hours, no years in business, no reviews. Hard to build trust. | High |
| P3 | No breadcrumb or back-to-directory link. | Medium |
| P4 | Service area shows only “Pretoria, Gauteng”. No suburbs. | Medium |
| P5 | “Primary service” label is unclear without a services list. | Low |
| P6 | Page title is “ABC Plumbers - local service provider”. Could carry the category and city for SEO. | Low |

### 2.4 Supplier sign-up ( /supplier/join )

**What works**

- Three-step explanation of what happens next (account, details, review).
- Honest note that approval, verification and indexing are separate.

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| J1 | Terms of Service and Privacy Policy links go to “#” (dead). Legal compliance risk. | High |
| J2 | No password requirements, no show/hide password toggle, no inline validation (verify). | Medium |
| J3 | Page shows only the logo, with no header navigation. Fine for focus, but there is no way back to the directory. | Low |
| J4 | Does not say what the supplier will need next (business registration, photos, areas) or how long review takes. | Medium |
| J5 | Mentions “first 5 leads free”? No. The pricing context is missing at the moment of sign-up. | Low |

### 2.5 Customer sign-up ( /signup )

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| C1 | Same dead Terms/Privacy links (“#”). | High |
| C2 | A customer account is promoted from the home page, but customers cannot yet send enquiries. Little value for signing up now. | Medium |
| C3 | Same password / validation gaps as J2. | Medium |
| C4 | No heading context (logo or nav) in the captured content. Verify the page has a brand header. | Low |

### 2.6 Request page ( /request )

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| R1 | Page shows only “Preparing the request options…”. The home and profile pages say intake is closed, but this page (as captured) does not clearly state that. Verify what a visitor actually sees. | High |
| R2 | Intro copy says “When requests are open…” with no date, no waitlist and no alternative. Dead end for every CTA on the site. | High |
| R3 | Opportunity: capture an email or WhatsApp number to notify the customer when their area opens. | High |

### 2.7 Blog ( /blog )

**Issues**

| # | Issue | Severity |
| --- | --- | --- |
| B1 | “Loading articles…” appears alongside rendered articles. | Medium |
| B2 | Cards have inconsistent structure; image alt text, category, title, excerpt and date run together (verify layout). No category filter even though posts are tagged For Suppliers / For Customers / Platform Updates. | Medium |
| B3 | Only 4 articles; no search or pagination. | Low |

### 2.8 Site-wide

| # | Issue | Severity |
| --- | --- | --- |
| G1 | Every page uses the same Open Graph title and description (home page text), including the directory and blog. | Medium |
| G2 | Legal links go to the old domain (growmeonline.co.za) while in-app links go to a different domain. Inconsistent. | Medium |
| G3 | Mix of “enquiry” and “request” wording for the same action. | Medium |
| G4 | Footer is minimal: no social links, no address or company registration, no sitemap beyond Quick Links. | Low |
| G5 | Accessibility: verify colour contrast, visible focus states, alt text on illustrations, form labels, and that the WhatsApp floating button does not cover content on mobile. | Medium |

---

## 3. Step-by-step fix plan

Phases are ordered by impact and dependency. Each step lists the **goal**, **what to do**, and **how to know it is done**.

### Phase 0: Preparation (half a day)

**Step 0.1: Capture a baseline**

- Take screenshots of every page at 375px (phone), 768px (tablet) and 1280px (desktop).
- Run Lighthouse (Performance, Accessibility, SEO) on /, /suppliers, /b/plumber, /supplier/join.
- *Done when:* a folder of before-screenshots and a score sheet exist.

**Step 0.2: Decide the pilot message**

- Agree on one sentence that describes the product today (for example: “A reviewed directory of plumbers, electricians and handymen in Johannesburg and Pretoria.”).
- Decide the enquiry status: open date, or waitlist.
- *Done when:* the sentence and status are written down and used as the source for every copy fix below.

**Step 0.3: Create a small style sheet**

- List colours, font sizes, spacing scale, button styles (primary / secondary / link) and card style.
- *Done when:* one page documents the tokens, ready to be applied as CSS variables or Tailwind config.

---

### Phase 1: Fix trust-breakers (1 to 2 days)

**Step 1.1: Remove or rewrite test listings** (S2, H5)

- Unpublish or edit: Best plumbers, DAF, Newbie plumber, Pro Plumbers.
- Write real 2 to 3 sentence descriptions in a consistent voice.
- *Done when:* no listing contains placeholder or joke text.

**Step 1.2: Fix dead legal links** (J1, C1, G2)

- Point Terms and Privacy on sign-up pages to the real URLs. Use the same domain pattern everywhere.
- *Done when:* every Terms/Privacy link opens the correct page in a new tab.

**Step 1.3: Align the copy with the pilot** (H3, H4, H6, H7)

- Replace “across the country” and “already growing” with pilot-accurate text.
- Standardise on one word for the supplier check, such as “Reviewed” or “Verified”, and explain it once.
- Replace “no middleman” with accurate wording about the team-reviewed introduction.
- Update footer and meta text to name the pilot services.
- *Done when:* a read-through finds no claim the product cannot support today.

**Step 1.4: Make the closed-enquiry state helpful** (R1 to R3, P1)

- Build the /request page so it clearly says enquiries are closed and why.
- Add a waitlist form: name, email or WhatsApp, service, area. Confirm submission on-screen.
- Replace the three profile CTAs with one primary button (“Join the waitlist” while closed, “Send enquiry” when open) and one status line.
- *Done when:* every enquiry button leads to something useful, and the closed message appears once per page.

---

### Phase 2: Navigation and layout (2 to 3 days)

**Step 2.1: Simplify the top navigation** (H1)

- Reduce to: Suppliers, How it works, Pricing (for suppliers), Blog, Contact, plus “List my business”.
- Remove “Categories” or give it a real destination (/suppliers?category=...).
- Prefix anchors with the home path (/#pricing) so they work from any page.
- Add a mobile menu (verify the current one) with a clear close button.
- *Done when:* every nav link works from every page on desktop and mobile.

**Step 2.2: Create one primary action in the hero** (H2)

- Keep the search form as the primary action.
- Reduce the secondary links to one line: “Are you a business? List your business”.
- Move “Create a customer account” to the footer or account menu until enquiries are open.
- *Done when:* the hero has one dominant button and one text link.

**Step 2.3: Tighten the home page structure** (H8, H13)

- Suggested order: Hero, How it works, Featured suppliers, Why trust us, For suppliers (with pricing), Blog preview, Contact, Footer.
- Merge “Useful tools” and “Built for both sides” into one section; they repeat the same points.
- Consider moving full pricing to /pricing and keeping a short summary on the home page.
- *Done when:* the page is about 30% shorter with no repeated messages.

**Step 2.4: Add breadcrumbs and back links** (P3, J3)

- Directory, then Category, then Business on profile pages.
- Add “Back to directory” on the profile and a home link on sign-up pages.
- *Done when:* no page is a dead end.

---

### Phase 3: Directory and profile redesign (3 to 5 days)

**Step 3.1: Add filters and search to the directory** (S1)

- Service and area dropdowns that match the home hero, plus a name search.
- Show result count and a clear “Reset filters” action.
- Keep filters in the URL so results can be shared.
- *Done when:* choosing a service on the home page lands on a pre-filtered directory.

**Step 3.2: Redesign the supplier card** (H5, S3, S7)

- Show logo or photo, name, services (up to 3 chips), area, and a short one-line description.
- Drop the generic “Local business” label. Keep one “Verified” badge with a tooltip explaining it.
- Use a consistent fallback avatar with the brand colour.
- *Done when:* two cards can be compared at a glance without opening them.

**Step 3.3: Shrink the directory hero** (S5)

- Remove or shrink the illustration so the first card is visible without scrolling on a laptop.
- *Done when:* at 1280x720 at least two cards show above the fold.

**Step 3.4: Enrich the profile page** (P2, P4, P5)

- Add: logo, photo gallery (up to 6), services list, suburbs served, years in business, working hours, and a plain-language “What verification covers” note.
- Add a sticky enquiry / waitlist button on mobile.
- Add the category and city to the page title for SEO (P6).
- *Done when:* a complete profile feels like a mini website for the business.

**Step 3.5: Handle loading and empty states** (S4, B1, H9)

- Replace “Loading…” text with skeleton placeholders matching the final layout.
- Add friendly empty states (“No suppliers match yet. Join the waitlist for this area.”).
- Ensure the loading text is removed once data arrives.
- *Done when:* no “Loading…” text remains visible after content loads.

---

### Phase 4: Forms and sign-up (2 days)

**Step 4.1: Improve account forms** (J2, C3)

- Add show/hide password, visible password rules, inline validation and clear error messages.
- Disable the button while submitting and show a success state.
- *Done when:* a first-time user can sign up without guessing the rules.

**Step 4.2: Set expectations on the supplier sign-up** (J4, J5)

- Add a short list: “You will need: business name, services, areas, 1 to 6 photos.”
- State the review time (for example, “within 2 working days”) and mention the first 5 free enquiries.
- *Done when:* a supplier knows what comes next before creating an account.

**Step 4.3: Clean up the contact form** (H11)

- Confirm the honeypot is hidden visually and from screen readers (aria-hidden, tabindex -1, off-screen).
- Fix the duplicated required marker on the subject field.
- Add a success message and an error state.
- *Done when:* the form passes a keyboard-only test and shows no stray labels.

---

### Phase 5: Visual polish and performance (2 to 3 days)

**Step 5.1: Apply the style sheet** (Step 0.3)

- Consistent button hierarchy, heading sizes, card radius, spacing and section backgrounds.
- Use one accent colour for primary actions only.
- *Done when:* every page uses the same tokens and no one-off styles remain.

**Step 5.2: Optimise images** (H12)

- Serve the hero illustration at appropriate sizes (the `sizes` attribute on next/image, maximum around 1200px).
- Use WebP/AVIF, and lazy-load images below the fold.
- *Done when:* Lighthouse performance on mobile is 85 or higher and the hero image is under 150 KB.

**Step 5.3: Fix the blog layout** (B2, B3, H10)

- Make each card: image, category tag, title, excerpt, date and read time, with clean spacing.
- Add category filter chips (For Suppliers, For Customers, Platform Updates).
- Confirm the “5 free leads / 0% commission” stats sit inside a proper stats strip or are removed.
- *Done when:* blog cards look identical in structure and the stats have a clear place.

---

### Phase 6: Accessibility, SEO and QA (2 days)

**Step 6.1: Accessibility pass** (G5)

- Check colour contrast (WCAG AA, 4.5:1 for body text).
- Add visible focus outlines, descriptive alt text for illustrations, and correct heading order (one H1 per page).
- Make sure the WhatsApp floating button does not cover form buttons on mobile.
- *Done when:* Lighthouse and axe report no critical issues.

**Step 6.2: Page-specific metadata** (G1, P6)

- Unique title, description and Open Graph tags for /suppliers, each profile, each blog post, sign-up pages.
- Add structured data (LocalBusiness) on profiles.
- *Done when:* sharing any page link shows the right title and description.

**Step 6.3: Consistent wording** (G3)

- Pick “enquiry” or “request” and apply it to buttons, headings and URLs (add a redirect if the URL changes).
- *Done when:* a search of the codebase finds only one term in user-facing text.

**Step 6.4: Final QA and re-test**

- Test on iPhone Safari, Android Chrome, desktop Chrome and Firefox.
- Click every link and run every form.
- Compare against the Step 0.1 baseline.
- *Done when:* all issues in this document are closed or consciously deferred.

---

## 4. Suggested timeline

| Phase | Focus | Effort |
| --- | --- | --- |
| 0 | Preparation | 0.5 day |
| 1 | Trust-breakers | 1 to 2 days |
| 2 | Navigation and layout | 2 to 3 days |
| 3 | Directory and profile | 3 to 5 days |
| 4 | Forms and sign-up | 2 days |
| 5 | Visual polish and performance | 2 to 3 days |
| 6 | Accessibility, SEO and QA | 2 days |
| **Total** |  | **about 13 to 18 working days** |

## 5. If you only have 2 days

Do these five, in this order:

1. Remove test listings (Step 1.1).
2. Fix the Terms and Privacy links (Step 1.2).
3. Rewrite overclaiming copy (Step 1.3).
4. Build a waitlist on /request and use one CTA on profiles (Step 1.4).
5. Fix the nav links and remove “Categories” (Step 2.1).

## 6. Open questions for you

- When do you expect enquiries to open? That decides how much of the home page should talk about the waitlist.
- Should the supplier check be called “Verified” or “Reviewed”?
- Do you want pricing kept on the home page, or moved to its own page?

If you share screenshots, or the repo, I can turn each step into detailed design specs or code changes.
