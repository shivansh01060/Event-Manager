import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Resolve packages from this project folder, not a parent folder
    root: process.cwd(),
  },
  experimental: {
    // Server Actions reject request bodies over 1 MB by default.
    // Sign-up uploads a logo of up to 2 MB, so raise the limit.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
