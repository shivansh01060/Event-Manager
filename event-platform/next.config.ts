import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Resolve packages from this project folder, not a parent folder
    root: process.cwd(),
  },
  experimental: {
    // Server Actions reject request bodies over 1 MB by default. The event wizard can send a banner AND
    // a logo (up to 3 MB each) in one request, so allow 8 MB.
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
