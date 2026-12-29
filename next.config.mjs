/** @type {import('next').NextConfig} */

/*
 * Baseline security headers.
 *
 * No Content-Security-Policy yet: the site loads Google Tag Manager, which
 * injects further scripts at runtime, so a policy written blind would break
 * analytics in production rather than in review. Add it in Report-Only first,
 * read what it would have blocked, then enforce.
 *
 * HSTS starts at one day deliberately. The header tells browsers to refuse
 * plain HTTP for that long and the instruction cannot be withdrawn early, so a
 * certificate or subdomain problem found after shipping is a day's outage
 * rather than a year's. Raise max-age to 31536000 once this has run clean.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=86400" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
