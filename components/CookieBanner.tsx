'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export const COOKIE_CONSENT_EVENT = 'hellas_cookie_consent_updated';
export const COOKIE_CONSENT_STORAGE_KEY = 'hellas_cookie_consent';

function clearAnalyticsCookies() {
  if (typeof document === 'undefined') return;
  const cookies = document.cookie.split(';').map((c) => c.trim().split('=')[0]);
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  const domains = [
    '',
    hostname,
    `.${hostname}`,
    parts.length >= 2 ? `.${parts.slice(-2).join('.')}` : '',
  ].filter(Boolean);

  cookies.forEach((name) => {
    if (name.startsWith('_ga') || name.startsWith('_gid') || name.startsWith('ph_')) {
      domains.forEach((domain) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}; SameSite=Lax`;
      });
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
    }
  });
}

function updateGoogleConsent(granted: boolean) {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    const state = granted ? 'granted' : 'denied';
    w.gtag('consent', 'update', {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state,
    });
  }
}

export default function CookieBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!saved) {
      setShowBanner(true);
    } else if (saved === 'all') {
      updateGoogleConsent(true);
    } else {
      updateGoogleConsent(false);
      clearAnalyticsCookies();
    }
  }, []);

  if (!mounted) return null;

  const handleAction = (acceptedAnalytics: boolean) => {
    const value = acceptedAnalytics ? 'all' : 'minimal';
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, value);

    updateGoogleConsent(acceptedAnalytics);
    if (!acceptedAnalytics) {
      clearAnalyticsCookies();
    }

    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
    setIsExpanded(false);
    setShowBanner(false);
  };

  if (!showBanner && !isExpanded) {
    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-[130px] left-4 md:bottom-8 md:left-8 w-12 h-12 bg-slate-900 border border-slate-700 rounded-full shadow-lg z-[100] flex items-center justify-center text-2xl hover:scale-105 hover:border-[#38BDF8] transition-all"
        aria-label="Cookie Indstillinger"
      >
        🍪
      </button>
    );
  }

  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-[130px] left-4 md:bottom-8 md:left-8 w-14 h-14 bg-slate-900 border-2 border-slate-700 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.5)] z-[100] flex items-center justify-center text-3xl hover:scale-110 hover:border-[#38BDF8] transition-all animate-bounce"
        aria-label="Cookie Indstillinger"
      >
        🍪
      </button>
    );
  }

  return (
    <div className="fixed bottom-[130px] left-4 right-4 md:left-8 md:right-auto md:bottom-8 md:max-w-sm bg-slate-900 border border-slate-700 p-5 rounded-2xl shadow-2xl z-[100]">
      <button
        type="button"
        onClick={() => setIsExpanded(false)}
        aria-label="Luk"
        className="absolute -top-3 -right-3 w-8 h-8 bg-slate-800 border border-slate-600 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-slate-700 transition-colors shadow-lg"
      >
        ✕
      </button>

      <div className="text-xs sm:text-sm font-medium opacity-90 leading-relaxed mb-4 text-gray-200">
        Vi bruger nødvendige cookies til din kurv og bestilling samt frivillig statistik (Google
        Analytics og PostHog) kun med dit samtykke.{' '}
        <Link href="/privacy" className="underline text-[#38BDF8] font-bold hover:text-sky-300">
          Læs mere i vores Privatlivspolitik.
        </Link>
      </div>

      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={() => handleAction(false)}
          className="flex-1 px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-[10px] sm:text-xs uppercase tracking-widest rounded-xl transition-colors active:scale-95 border border-gray-700"
        >
          Kun nødvendige
        </button>
        <button
          type="button"
          onClick={() => handleAction(true)}
          className="flex-1 px-5 py-3 bg-[#38BDF8] hover:bg-sky-400 text-[#0B1120] font-black text-[10px] sm:text-xs uppercase tracking-widest rounded-xl transition-colors active:scale-95"
        >
          Accepter alle
        </button>
      </div>
    </div>
  );
}
