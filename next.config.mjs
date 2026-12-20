import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let withSentryConfig = (cfg) => cfg;

try {
  const sentryModule = require('@sentry/nextjs');
  if (typeof sentryModule?.withSentryConfig === 'function') {
    withSentryConfig = sentryModule.withSentryConfig;
  }
} catch {
  // Αν δεν είναι διαθέσιμο στο build step, προχωράει κανονικά το Next config
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'keolpijcsvwsrzkjqtke.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  disableLogger: true,
});
