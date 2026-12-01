/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@meadowbrook/ui-core",
    "@meadowbrook/site-core",
    "@meadowbrook/sanity-schemas",
    "@meadowbrook/modules",
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
};

export default nextConfig;
