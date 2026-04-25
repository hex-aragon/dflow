/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@styleagent/shared"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
  async rewrites() {
    const buyer = process.env.BUYER_AGENT_URL ?? "http://localhost:3001";
    const seller = process.env.SELLER_AGENT_URL ?? "http://localhost:3011";
    return [
      { source: "/api/buyer/:path*", destination: `${buyer}/api/:path*` },
      { source: "/api/seller/:path*", destination: `${seller}/api/:path*` },
    ];
  },
};
export default nextConfig;
