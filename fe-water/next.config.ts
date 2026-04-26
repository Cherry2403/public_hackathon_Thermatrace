import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained build under .next/standalone — ideal for Docker / Railway.
  // For Vercel deployments, remove `output: "standalone"` (Vercel handles it automatically).
  output: "standalone",

  // Allow next/image to serve optimised images from the same origin.
  // Add remote hostnames here if you serve images from an external CDN.
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
