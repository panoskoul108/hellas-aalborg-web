'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';

let isPostHogInitialized = false;

const EXCLUDED_PATH_PREFIXES = ['/admin', '/tv'];

function isExcludedPath(pathname: string | null | undefined) {
  if (!pathname) return false;
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export default function PostHogClientInit() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentPath = pathname || window.location.pathname || '';
    const shouldExclude = isExcludedPath(currentPath);

    if (shouldExclude) {
      if (isPostHogInitialized) {
        posthog.stopSessionRecording();
        posthog.opt_out_capturing();
      }
      return;
    }

    const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com';

    if (!apiKey) return;

    if (!isPostHogInitialized) {
      posthog.init(apiKey, {
        api_host: apiHost,
        person_profiles: 'identified_only',
        capture_pageview: true,
        capture_pageleave: true,
        autocapture: true,
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: '[data-ph-mask], input[type="tel"], input[type="email"]',
        },
        sanitize_properties: (properties) => {
          if (!properties) return properties;
          const cleaned = { ...properties };
          delete cleaned.$current_url_phone;
          return cleaned;
        },
      });
      isPostHogInitialized = true;
    } else if (posthog.has_opted_out_capturing()) {
      posthog.opt_in_capturing();
      posthog.startSessionRecording();
    }
  }, [pathname]);

  return null;
}
