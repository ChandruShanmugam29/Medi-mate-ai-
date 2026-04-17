/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "arlixhusiutuyxzpqqsu.supabase.co",
      },
    ],
  },
};
export default nextConfig;
