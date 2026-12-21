'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';

let isPostHogInitialized = false;

export default function PostHogClientInit() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const path = window.location.pathname || '';
    // Εξαιρούμε τις οθόνες TV και το Admin panel από analytics / session replay
    if (path.startsWith('/tv') || path.startsWith('/admin')) {
      if (isPostHogInitialized) {
        posthog.opt_out_capturing();
      }
      return;
    }

    const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com';

    if (!apiKey || isPostHogInitialized) return;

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
  }, []);

  return null;
}
