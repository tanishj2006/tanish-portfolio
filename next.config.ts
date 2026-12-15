import type { NextConfig } from "next";

// transpilePackages: ["three"] and optimizePackageImports for @react-three/*
// lived here for the v1 hero's WebGL canvas. Nothing has imported those
// packages since Act I was rebuilt as type, and the packages themselves are
// gone from package.json, so the config referenced nothing.
// Basic hardening headers. No CSP yet: GSAP writes inline styles and Next
// injects inline scripts, so a CSP needs nonces; not worth the risk here.
// HSTS is added by Vercel on the custom domain.
const securityHeaders = [
  // SAMEORIGIN, not DENY: still blocks other sites from framing this one,
  // but lets the site preview its own pages (e.g. a responsive test page).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
