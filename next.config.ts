import type { NextConfig } from "next";

// Date du dernier déploiement (calculée à chaque build), affichée sur les pages légales.
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_DATE: BUILD_DATE },
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/cartes-digitales.html", destination: "/cartes-digitales", permanent: true }];
  },
  images: { unoptimized: true },
};
export default nextConfig;
