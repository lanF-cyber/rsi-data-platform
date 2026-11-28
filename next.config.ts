import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    localPatterns: [
      {
        pathname: "/horsecoder-storage/**",
      },
    ],
  },
  async rewrites() {
    return ["/rsi-skills", "/dataTesting-core"].map(prefix => ({
      source: prefix + "/:path*",
      destination: "http://127.0.0.1:30845/:path*",
    }));
  },
};

export default nextConfig;
