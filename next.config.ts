import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  webpack(config, { isServer }) {
    if (isServer) {
      config.resolve.alias = {
        ...(config.resolve.alias ?? {}),
        "cloudflare:workers": path.resolve(process.cwd(), "src/lib/cloudflare-workers-node.ts"),
      };
    }
    return config;
  },
};

export default nextConfig;
