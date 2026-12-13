export const SITE_NAME = 'GrowMeOnline';
export const WHATSAPP_URL =
  'https://wa.me/27818680007?text=Hi%20GrowMeOnline%2C%20I%20have%20a%20question.';
export const SITE_TAGLINE =
  'Find reliable suppliers with confidence, or showcase your business and receive qualified customer enquiries. All on one trusted platform.';
// Resolved at build time. BETTER_AUTH_URL is already required, so it backs up
// NEXT_PUBLIC_BASE_URL and a fresh deploy gets correct OG/sitemap/robots URLs.
const configuredSiteUrl =
  process.env.NEXT_PUBLIC_BASE_URL ??
  process.env.BETTER_AUTH_URL ??
  'http://localhost:3000';
export const SITE_URL = configuredSiteUrl.replace(/\/+$/, '');

export const GITHUB_URL =
  'https://github.com/laguillo/nextjs-better-auth-prisma-template';

const RAILWAY_DEPLOY_BASE =
  'https://railway.com/deploy/nextjs-better-auth-prisma-template';

/**
 * Railway deploy link. `placement` is sent as `utm_content` so Railway's
 * referral stats show which CTA on the page converts best.
 */
export function railwayDeployUrl(placement: string) {
  const params = new URLSearchParams({
    referralCode: 'HKQvZr',
    utm_medium: 'integration',
    utm_source: 'template',
    utm_campaign: 'generic',
    utm_content: placement
  });
  return `${RAILWAY_DEPLOY_BASE}?${params.toString()}`;
}
