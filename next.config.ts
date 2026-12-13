
import type {NextConfig} from 'next';

const isDev = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  /* config options here */
  distDir: isDev ? '.next-dev' : '.next',
  output: 'standalone',
  serverExternalPackages: [
    'firebase-admin',
    'genkit',
    '@genkit-ai/googleai',
    '@genkit-ai/next',
  ],
  experimental: {
    webpackMemoryOptimizations: true,
    cpus: 1,
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      'lodash',
    ],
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
