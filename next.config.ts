import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  distDir: isDev ? '.next-dev' : '.next',
  productionBrowserSourceMaps: false,
  serverExternalPackages: [
    'firebase-admin',
    'genkit',
    '@genkit-ai/googleai',
    '@genkit-ai/next',
  ],
  experimental: {
    webpackMemoryOptimizations: true,
    webpackBuildWorker: false,
    preloadEntriesOnStart: false,
    cpus: 1,
    staticGenerationMaxConcurrency: 2,
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      'lodash',
    ],
  },
  webpack: (config, { dev }) => {
    if (!dev) {
      // Prevent webpack from writing 450MB+ persistent pack cache into RAM-backed tmpfs
      config.cache = false;
    }
    return config;
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
