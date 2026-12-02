# Kandua-Inspired Design and Feature Brief

**Prepared:** 2 December 2026  
**Reference reviewed:** [Kandua](https://kandua.com/) public homepage  
**Purpose:** Turn useful marketplace UX patterns into a practical, honest visual-improvement plan for GrowMeOnline (GMO).

This is a product and implementation brief, not a claim that Kandua's capabilities are present in GMO. Use the reference for general interaction and presentation ideas only. Do not copy its branding, wording, layout pixel-for-pixel, or images.

## 1. What Kandua does well

The public homepage reviewed has a strong, customer-first sequence:

1. A short promise and one obvious primary action.
2. Social proof close to the hero.
3. A broad service-category menu.
4. A visual explanation of the customer journey.
5. Trust and safety benefits.
6. Customer testimonials.
7. A job-management preview and repeat calls to action.

The visual impression is friendly and confident: a compact floating-looking header, oversized headline, bright primary button, pale gradient backdrop, large people photography, comfortable spacing, and distinct content sections. The page makes the first step obvious before explaining the wider product.

Kandua also markets guided booking, AI home guidance, matching, job tracking, quote approvals, and secure payments. These are observations about Kandua's public marketing page, not verified claims about its internal implementation.

## 2. GMO today: useful foundations to keep

GMO already has important building blocks for an effective redesign:

- The homepage already has two clear audiences and calls to action: **Find a Supplier** and **List My Business**.
- The supplier directory supports service and area filters and only returns eligible public profiles.
- Supplier profiles support offerings, approved media, and per-field public contact preferences.
- The service-request form has structured category questions, timing, material responsibility, contact preference, privacy notice, and a request reference.
- Client, supplier, and admin areas are already distinct.
- The admin dashboard has actual pilot coverage and operational metrics.
- The site already has homepage sections for features, supplier cards, the two audiences, pricing, about, blog, and contact.

Relevant implementation areas:

- Homepage and hero: [`src/app/(public)/page.tsx`](../src/app/(public)/page.tsx)
- Feature cards: [`src/components/landing/features.tsx`](../src/components/landing/features.tsx)
- Homepage content sections: [`src/components/landing/homepage-sections.tsx`](../src/components/landing/homepage-sections.tsx)
- Request form: [`src/app/(public)/request/request-form.tsx`](../src/app/(public)/request/request-form.tsx)
- Supplier directory: [`src/app/(public)/suppliers/page.tsx`](../src/app/(public)/suppliers/page.tsx)
- Public supplier profiles: [`src/app/(public)/b/[slug]/page.tsx`](../src/app/(public)/b/[slug]/page.tsx)
- Pilot safeguards and current state: [`docs/PILOT_READINESS.md`](./PILOT_READINESS.md) and [`docs/IMPLEMENTATION-STATUS.md`](./IMPLEMENTATION-STATUS.md)

## 3. Recommended GMO design direction

Make GMO feel **welcoming, trustworthy, and locally grounded** rather than imitate Kandua's blue palette or product promises. Keep GMO's teal identity, but use stronger contrast, richer real imagery, and more deliberate page rhythm.

### Homepage hierarchy

1. **Simplify the hero.** Lead with one customer outcome, for example: “Find a trusted local service provider.” Keep “Find a Supplier” as the primary action and “List My Business” as a clear secondary action.
2. **Add a compact discovery panel.** Put service and area selection in or directly below the hero, linking into the existing `/suppliers` filters. Keep a separate request action only where its current intake state is made clear.
3. **Show honest trust cues.** Prefer “Profiles reviewed by our team,” “Public contact details are supplier-controlled,” and real service-area coverage. Do not add made-up ratings, review counts, completed-job totals, supplier counts, or response-time claims.
4. **Use real, approved imagery.** Prioritize approved supplier cover/gallery media or commissioned local customer/provider photography. Avoid stock imagery that implies endorsements or service outcomes GMO cannot substantiate.
5. **Replace long generic explanations with visual storytelling.** Use a short three-step graphic: describe the need → GMO reviews the request → suitable next step. Explain that an introduction is not guaranteed.
6. **Keep the supplier journey visible.** Use a contrasting supplier-focused section with a preview of a real public profile and a “List your business” CTA.
7. **Finish with proof and practical links.** Feature actual approved suppliers, useful blog content, and contact details. If customer testimonials are added, collect permission and verify the source first.

### Visual system

- Keep the recognizable teal accent; use a warm off-white or pale teal background for the hero, with a restrained gradient or decorative shape rather than a full-screen visual effect.
- Increase headline scale and reduce supporting copy width for clear scanning.
- Use a consistent button hierarchy and larger touch targets.
- Alternate quiet backgrounds with white card sections to give the page rhythm.
- Give cards clear borders, restrained shadows, rounded corners, and image crops that work on mobile.
- Use small, purposeful transitions only; respect reduced-motion preferences.
- Check mobile first: navigation, primary CTA, discovery controls, and supplier cards should work without horizontal scrolling.

## 4. Features to consider, in priority order

### Priority 1 — Improve the first visit (visual and navigation)

- Turn the hero into a direct service-discovery entry point using the existing category/city data and directory query parameters.
- Add a curated set of service shortcuts only for categories currently supported in the customer request flow.
- Show available supplier cards with approved imagery when real eligible records exist.
- Add meaningful empty states when the selected area/category has no eligible suppliers.
- Make the current controlled-pilot status obvious around request CTAs when intake is closed.

### Priority 2 — Make the request flow easier

- Break the existing long form into a short, accessible step-by-step flow (service and area → job details → contact and consent → review/submit).
- Preserve all current validation, category-specific questions, privacy consent, submission key, attribution, and supplier-targeting behavior.
- Add a progress indicator, back navigation, and a final review of what will be submitted.
- Keep error messages tied to the relevant field and preserve entered values when moving between steps.
- Never label a request as booked, matched, or accepted just because it was submitted.

### Priority 3 — Make trust tangible

- Explain what “reviewed” or “verified” means in simple, precise terms, based on the real admin process.
- Show only verified status that the application actually stores; do not imply background checks or qualifications unless GMO performs and records them.
- Add reviews or testimonials only after establishing a genuine review source, consent, moderation, and a data model for provenance.
- Keep contact privacy preferences clear on profile pages and in supplier onboarding.

### Later — Workflow features requiring separate decisions

Kandua's job tracking, quote approval, messaging, AI guidance, and online payments are larger product capabilities, not visual enhancements. GMO currently has no paid subscription/payment flow, no customer-facing quote approval journey, and no active automated message delivery. Treat these as separate product projects with owner approval, privacy/security design, operational support, provider selection, and end-to-end testing.

In particular:

- **AI/home guidance:** do not provide diagnosis or emergency instructions without a separately reviewed safety scope. Route emergencies to appropriate local emergency services.
- **Payments:** do not collect money or represent payment as protected until an approved provider, reconciliation, refund/dispute handling, and legal review are implemented.
- **Matching and messaging:** keep the existing manual review, consent, eligibility, and supplier-specific request rules. No mass dispatch or unsolicited contact.
- **Job tracking and quotes:** first define who owns status updates, what suppliers and clients can see, and what happens when parties disagree.

## 5. Suggested implementation plan

### Phase A — Landing-page visual refresh

- Rework the hero and navigation visual hierarchy.
- Add the service/area discovery entry using existing directory data.
- Improve featured supplier cards with approved images, responsive layouts, and honest status labels.
- Add consistent section spacing, typographic scale, and mobile CTA behavior.
- Preserve existing attribution tracking, public-intake gate, site metadata, and current route behavior.

### Phase B — Guided request experience

- Refactor the existing request form into progressive steps without changing server-side rules.
- Test guest and supplier-targeted flows, validation, retry behavior, privacy consent, analytics events, and the closed-intake state.
- Keep a visible non-emergency notice and the staffed-review expectation.

### Phase C — Evidence-led trust content

- Agree on definitions for supplier review and verification.
- Gather approved photography and any genuine, consented customer feedback.
- Only then add testimonials, rating summaries, or quantitative claims.

### Phase D — Product discovery for future capabilities

- Write separate requirements and launch gates for messaging, quote/job management, AI guidance, and payments.
- Do not imply those capabilities in the homepage until each is implemented, tested, staffed, and approved.

## 6. Implementation and acceptance checklist

- Reuse existing public supplier, category, city, and request services instead of duplicating data or creating mock inventory.
- Do not bypass the intake flag, five-eligible-supplier coverage gate, admin review, consent checks, or public visibility rules.
- Follow the repository's Next.js 16 Cache Components patterns; consult the installed Next.js guide before changing request-time route behavior.
- Use existing Tailwind CSS 4 and Base UI conventions.
- Keep keyboard operation, visible focus, semantic headings, alt text, readable contrast, and reduced-motion behavior.
- Verify at mobile and desktop widths.
- Test the directory links, enquiry form, supplier CTA, auth links, blog links, and contact links.
- Validate the relevant tests and run the project's build and lint checks for implementation changes.
- Confirm every public claim matches a capability currently implemented and enabled in the target environment.

## 7. Success measures

Measure changes using GMO's existing privacy-safe funnel events and actual directory behavior:

- Homepage visits that continue to the supplier directory or request page.
- Category/area filter usage and directory-to-profile visits.
- Form opened-to-valid-submission rate, while separating intake-closed views and failed submissions.
- Supplier join starts and completed submissions.
- Mobile usability, accessibility checks, and page performance.

Do not optimize conversion by weakening consent, overstating verification, hiding pilot limits, or counting simulated/test data as live marketplace success.
