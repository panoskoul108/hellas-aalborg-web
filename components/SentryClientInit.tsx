'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

let sentryClientInitialized = false;

export default function SentryClientInit() {
  useEffect(() => {
    if (sentryClientInitialized) return;
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;

    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: 0.1,
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 1.0,
      integrations: [
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],
      environment: process.env.NODE_ENV,
    });

    sentryClientInitialized = true;
  }, []);

  return null;
}
