// === frontend/next.config.js ===

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Direct API calls to localhost:5000 — no rewrites needed
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/**",
      },
    ],
  },
};

module.exports = nextConfig;
