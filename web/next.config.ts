import type { NextConfig } from "next";

// The policy fitted to what the app loads: its own origin, the self-hosted font, and the inline
// scripts and styles Next.js writes into every page. Nonces would need every page rendered per
// request, which the cached pages here are not, so 'unsafe-inline' stands in for them.
// Sentry reports from the server only, and Google sign-in is a redirect, so neither needs an origin.
// Enforced after a real browser run over the key pages (visitor and demo, phone and desktop)
// recorded no violation; e2e/csp.spec.ts keeps checking that. See SECURITY.md.
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: policy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Every response from the app, pages, static files and error pages alike.
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // The browser only talks to this app; /api/* is forwarded to FastAPI.
  async rewrites() {
    const api = process.env.API_URL ?? "http://localhost:8000";
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
