import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Use the TypeScript compiler API directly. The CLI path is unnecessary here
  // and can lose captured child-process output in restricted build environments.
  experimental: {
    useTypeScriptCli: false,
  },
};

export default nextConfig;
