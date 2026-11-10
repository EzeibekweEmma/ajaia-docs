import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Preserve the assessment's repository instructions instead of allowing the
  // development server to append framework-managed content to AGENTS.md.
  agentRules: false,
  // Use the TypeScript compiler API directly. The CLI path is unnecessary here
  // and can lose captured child-process output in restricted build environments.
  experimental: {
    useTypeScriptCli: false,
  },
};

export default nextConfig;
