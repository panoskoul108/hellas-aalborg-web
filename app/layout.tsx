import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import CookieBanner from '@/components/CookieBanner';
import SentryClientInit from '@/components/SentryClientInit';
import PostHogClientInit from '@/components/PostHogClientInit';

const GOOGLE_ADS_TAG_ID = 'G-XM1BVGHM2R';
const GA_ANALYTICS_ID = 'G-QX0S5XEP3Y';

export const viewport: Viewport = {
  themeColor: '#0B1120',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: 'Hellas Aalborg | Ægte Græsk Gyros i Aalborg',
  description:
    'Oplev den autentiske græske stemning i hjertet af Aalborg. Vi bringer opskrifterne direkte fra Grækenland til dig. Bestil Takeaway eller via Wolt.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Hellas',
  },
  icons: {
    icon: '/logo.png',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'Hellas Aalborg | Smagen af Grækenland',
    description: 'Autentisk græsk mad i hjertet af Aalborg. Bestil Takeaway eller via Wolt.',
    url: 'https://hellasaalborg.dk',
    siteName: 'Hellas Aalborg',
    images: [
      {
        url: '/foto1.jpg',
        width: 1200,
        height: 630,
        alt: 'Hellas Aalborg Authentic Greek Food',
      },
    ],
    locale: 'da_DK',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="da" className="scroll-smooth" suppressHydrationWarning>
      <body
        className="bg-[#0B1120] text-gray-200 antialiased selection:bg-[#38BDF8] selection:text-[#0B1120]"
        suppressHydrationWarning
      >
        {/* Consent Mode v2 default DENIED πριν φορτώσει το gtag */}
        <Script
          id="google-consent-default"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              (function() {
                var saved = null;
                try { saved = localStorage.getItem('hellas_cookie_consent'); } catch (e) {}
                var granted = saved === 'all' ? 'granted' : 'denied';
                gtag('consent', 'default', {
                  ad_storage: granted,
                  ad_user_data: granted,
                  ad_personalization: granted,
                  analytics_storage: granted,
                  wait_for_update: 500
                });
              })();
            `,
          }}
        />

        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_TAG_ID}`}
          strategy="afterInteractive"
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GOOGLE_ADS_TAG_ID}', {
                page_path: window.location.pathname,
              });
              gtag('config', '${GA_ANALYTICS_ID}', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />

        <SentryClientInit />
        <PostHogClientInit />
        {children}
        <CookieBanner />

        {/* Service Worker για το PWA */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function() { console.log('SW registered'); },
                    function(err) { console.log('SW registration failed: ', err); }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
