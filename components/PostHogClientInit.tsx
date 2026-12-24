'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
} from '@/components/CookieBanner';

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

    const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com';

    if (!apiKey) return;

    const applyPostHogState = (consentValue: string | null) => {
      const hasConsent = consentValue === 'all';

      // Αν είναι σε /admin ή /tv ή ΔΕΝ υπάρχει συγκατάθεση -> σταματάμε
      if (shouldExclude || !hasConsent) {
        if (isPostHogInitialized) {
          posthog.stopSessionRecording();
          posthog.opt_out_capturing();
        }
        return;
      }

      // Υπάρχει συγκατάθεση και επιτρέπεται το path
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
    };

    // Αρχικός έλεγχος στο load / αλλαγή σελίδας
    applyPostHogState(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));

    // Ακούμε live αν ο χρήστης πατήσει "Accepter alle" ή "Kun nødvendige" στο CookieBanner
    const onConsentUpdate = (event: Event) => {
      const custom = event as CustomEvent<string>;
      applyPostHogState(
        custom.detail ?? localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)
      );
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, onConsentUpdate);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onConsentUpdate);
  }, [pathname]);

  return null;
}
