import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    distDir: isDevServer ? '.next-dev' : '.next',
    output: 'standalone',
    productionBrowserSourceMaps: false,
    serverExternalPackages: ['firebase-admin'],
    outputFileTracingExcludes: {
      '*': [
        'node_modules/@swc/core*',
        'node_modules/@esbuild*',
        'node_modules/esbuild*',
        'node_modules/typescript*',
        'node_modules/eslint*',
        'node_modules/caniuse-lite/**',
        'node_modules/genkit*',
        'node_modules/@genkit-ai/**',
        'node_modules/@opentelemetry/sdk-*/**',
        'node_modules/@opentelemetry/exporter-*/**',
        'node_modules/@opentelemetry/otlp-*/**',
        'node_modules/@google-cloud/**',
        'node_modules/google-gax/**',
        'node_modules/@grpc/**',
        'node_modules/protobufjs/**',
        'node_modules/firebase-admin/lib/firestore/**',
        'node_modules/firebase-admin/lib/storage/**',
        'node_modules/firebase-admin/lib/messaging/**',
        'node_modules/firebase-admin/lib/database/**',
        'node_modules/firebase-admin/lib/machine-learning/**',
        'node_modules/firebase-admin/lib/remote-config/**',
        'node_modules/firebase-admin/lib/security-rules/**',
        'node_modules/tailwindcss*',
        'node_modules/@img/sharp*',
        'node_modules/sharp*',
        'node_modules/xlsx/**',
        'node_modules/jspdf*/**',
        'node_modules/recharts/**',
        '.next-dev/**',
        '.git/**',
      ],
    },
    experimental: {
      webpackMemoryOptimizations: true,
      webpackBuildWorker: true,
      parallelServerCompiles: false,
      parallelServerBuildTraces: true,
      serverMinification: false,
      preloadEntriesOnStart: false,
      cpus: 2,
      staticGenerationMaxConcurrency: 4,
      optimizePackageImports: [
        'lucide-react',
        'recharts',
        'date-fns',
        'lodash',
        'firebase/firestore',
        'firebase/auth',
        'firebase/storage',
      ],
    },
    webpack: (config, { dev, isServer }) => {
      if (!dev && config.cache && typeof config.cache === 'object' && config.cache.type === 'filesystem') {
        config.cache.compression = 'gzip';
      }
      if (isServer) {
        // Client Firebase SDK is never executed with gRPC on the server;
        // stubbing gRPC in webpack server bundles cuts ~3MB from every SSR page chunk and slashes trace time.
        config.resolve = config.resolve || {};
        config.resolve.alias = {
          ...(config.resolve.alias || {}),
          '@grpc/grpc-js': false,
          '@grpc/proto-loader': false,
        };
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
      unoptimized: true,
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
}
