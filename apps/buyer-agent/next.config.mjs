/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@styleagent/shared"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      const externals = Array.isArray(config.externals) ? config.externals : [config.externals].filter(Boolean);
      externals.push("@virtuals-protocol/acp-node", "@coinbase/agentkit");
      config.externals = externals;
    }
    return config;
  },
};
export default nextConfig;
