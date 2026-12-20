'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="el">
      <body className="min-h-screen bg-[#0B1120] text-white flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Κάτι πήγε στραβά</h2>
        <p className="text-sm text-slate-300 mb-4">
          Το σφάλμα καταγράφηκε αυτόματα.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-sky-400 text-[#0B1120] font-bold"
        >
          Δοκιμή ξανά
        </button>
      </body>
    </html>
  );
}
