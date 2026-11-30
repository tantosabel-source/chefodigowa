import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Studio uploads can use any image URL without extra configuration.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
