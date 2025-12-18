import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the Turbopack root to this workspace to avoid picking up parent lockfiles.
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
