import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  ...(process.env.BUILD_STATIC === '1' ? { output: 'export' } : {}),
};

export default nextConfig;
