'use client';

import { useEffect } from 'react';
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
} from '@/components/CookieBanner';

const GOOGLE_ADS_TAG_ID = 'G-XM1BVGHM2R';
const GA_ANALYTICS_ID = 'G-QX0S5XEP3Y';

let isGaLoaded = false;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function loadGoogleAnalytics() {
  if (typeof window === 'undefined' || isGaLoaded) return;

  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  }
  window.gtag = gtag;

  gtag('js', new Date());
  gtag('consent', 'default', {
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
    analytics_storage: 'granted',
  });
  gtag('config', GOOGLE_ADS_TAG_ID, {
    page_path: window.location.pathname,
  });
  gtag('config', GA_ANALYTICS_ID, {
    page_path: window.location.pathname,
  });

  const script = document.createElement('script');
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_TAG_ID}`;
  script.async = true;
  document.head.appendChild(script);

  isGaLoaded = true;
}

function disableGoogleAnalytics() {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
  }
}

export default function GoogleAnalyticsInit() {
  useEffect(() => {
    const applyConsent = (value: string | null) => {
      if (value === 'all') {
        loadGoogleAnalytics();
      } else {
        disableGoogleAnalytics();
      }
    };

    applyConsent(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));

    const onConsentUpdate = (event: Event) => {
      const custom = event as CustomEvent<string>;
      applyConsent(custom.detail ?? localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, onConsentUpdate);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onConsentUpdate);
  }, []);

  return null;
}
