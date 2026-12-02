# GrowMeOnline App Feature Guide

**Purpose:** A short, step-by-step guide for explaining the app to management, staff, and students.

## 1. What GrowMeOnline is

GrowMeOnline is a South African local-services marketplace. It connects customers with reviewed service providers while GrowMeOnline staff control the enquiry and supplier-review process.

The app has four main audiences:

- **Visitors:** browse suppliers and submit a service request.
- **Clients:** create an account and view their profile and enquiries.
- **Suppliers:** create a business profile and manage public contact choices.
- **Administrators:** review suppliers, enquiries, coverage, follow-ups, and audit records.

## 2. Public website

### Homepage

The homepage explains the two main journeys:

1. Find a supplier.
2. List a business.

It also links to:

- Supplier directory
- How it works
- Service categories
- Pricing
- About
- Blog
- Contact
- Login and account registration

### Find suppliers

1. Open **Suppliers**.
2. Select a **service**.
3. Select an **area**.
4. Select **Apply**.
5. Open **View profile** for a supplier.

The directory shows only suppliers that are active, approved, and verified. At present, it is primarily prepared for pilot areas in Johannesburg and Pretoria.

### Supplier business page

A public supplier page may show:

- Business name and public slug
- Tagline and description
- Logo, cover image, and gallery
- Services and offerings
- Service areas
- Selected public contact details
- A **Request this supplier** button

Contact name, phone, email, and website are private unless the supplier explicitly chooses to publish each field.

### Submit a service request

1. Open **Find a Supplier**, or open a supplier page and select **Request this supplier**.
2. Select the service needed.
3. Select the city.
4. Describe the work in detail.
5. Select timing and who will provide materials.
6. Complete the category-specific questions.
7. Enter your name and phone number.
8. Add an email if desired.
9. Choose phone call or WhatsApp.
10. Accept the privacy notice.
11. Select **Send request**.

Save the returned public reference. GrowMeOnline staff review the request before it is shared with a provider.

**Important:** public enquiry intake is currently controlled. It remains closed unless the app is explicitly configured and supplier coverage is sufficient. It is not an emergency service.

### Join as a supplier

The **List My Business** button opens supplier registration.

The supplier journey is:

1. Create an account.
2. Verify the email address.
3. Complete the supplier profile.
4. Save the draft.
5. Submit the profile for review.
6. Wait for approval and verification.
7. When public, the profile may appear in the directory.

A submitted or approved profile is locked for normal editing until it is returned for changes or otherwise reopened.

### Blog

Open **Blog** to read published articles or filter by category. Articles are currently seeded and managed from the database; there is no public or admin authoring interface included in this pilot.

## 3. Client account

Create a normal account and verify the email address. A verified client can open **Dashboard** and use:

- **My profile:** update the name, phone number, and preferred contact method.
- **My enquiries:** view account-linked requests and open an enquiry detail page.

Email verification is required before client profile features are enabled. The client privacy/deletion area can submit a deletion request, but the approved retention and identity-verification process must be followed by staff before records are removed.

## 4. Supplier account

After sign-in and email verification, open **Supplier profile**.

The supplier can:

- Add or edit business details
- Set a public slug
- Choose the business type
- Select categories and service areas
- Add offerings
- Add phone, email, website, and contact name
- Save a draft
- Submit for admin review
- Read review feedback
- View a private profile preview
- Manage approved and pending media
- Choose which contact fields may be public

Supplier profile statuses:

- **Draft:** private work in progress
- **Pending approval:** waiting for staff review
- **Changes requested:** staff provided feedback and changes are allowed
- **Approved:** passed profile review
- **Suspended:** not active

A profile is only public when it is approved, verified, active, and indexable.

## 5. Admin panel

Admin features are available at `/admin` after signing in with an account whose role is `admin`.

### Dashboard

The dashboard shows live operational counts, including:

- Enquiries received
- Qualified and rejected enquiries
- Leads dispatched
- Landing and request-form funnel activity
- Supplier coverage
- Supplier response activity
- Open follow-ups
- Follow-through outcomes
- Top service categories and locations
- Recent operational activity

The dashboard does not show simulated records as real supplier coverage or launch readiness.

### Supplier register

Use **Suppliers** to:

- Add or edit supplier records
- Confirm services and service areas
- Set review status
- Verify suppliers
- Control public indexability
- Preview private or public profiles
- Request changes
- Approve or suspend profiles
- Review and moderate media
- Archive or restore records

Restoring an archived supplier resets it to a private draft and clears previous public verification/indexability decisions. Fresh review is required.

### Enquiries

Use **Enquiries** to:

- Filter requests by status
- Open and review a request
- Check possible duplicate requests
- Record contact verification
- Set availability and follow-up work
- Dispatch only to eligible selected suppliers
- Record the enquiry outcome

Before dispatch, staff must verify the customer contact channel and obtain approval to share the relevant request details.

### Follow-ups

Use **Follow-ups** to review work due or overdue after an enquiry has been assigned.

### Outbox

Use **Outbox** to inspect queued operational events. At present, the outbox records pending events inside the app; it does not send email or WhatsApp messages unless a provider and delivery worker are approved and enabled.

### Audit log

Use **Audit log** to review recorded supplier, enquiry, dispatch, availability, and follow-up changes.

### Pilot readiness

Use **Pilot readiness** to check:

- Automatic supplier-coverage gates
- Public-intake configuration
- Staff and operations readiness
- Privacy and approval work
- Database and deployment work

Public intake remains closed unless both the configuration flag and the five-supplier coverage gate are satisfied.

## 6. Recommended 10-minute demonstration

1. Open the homepage and explain the customer and supplier journeys.
2. Open **Suppliers** and filter by category and city.
3. Open an approved supplier profile.
4. Explain that public contact details are optional and controlled by the supplier.
5. Open the request form and show the required questions.
6. Explain that submission creates a reference and enters the staff review queue.
7. Sign in as a client and show profile and enquiry pages.
8. Sign in as a supplier and show draft, review status, private preview, and contact controls.
9. Sign in as an admin and show supplier coverage, enquiries, follow-ups, outbox, readiness, and audit.
10. End with the current limitations: intake closed, no live payments, no live messaging, and no blog CMS.

## 7. Current boundaries

Do not present these features as live unless owners have approved activation:

- Public enquiry intake
- Paid subscriptions or billing
- Automated email or WhatsApp delivery
- Public supplier media uploads in production
- Retention/deletion execution
- Blog authoring and publishing
- Live customer or supplier data in the current test database

The current pilot database and environment are for controlled testing. Production records, credentials, backups, privacy processes, and monitoring require separate approval.
