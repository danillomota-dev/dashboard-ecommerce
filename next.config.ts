import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A checagem completa já é executada separadamente; evita travamento do worker no build da Vercel.
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
