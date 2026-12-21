'use client';

import posthog from 'posthog-js';

export type CheckoutEventName =
  | 'checkout_opened'
  | 'submit_order_clicked'
  | 'order_created'
  | 'order_insert_failed';

export function trackCheckoutEvent(
  event: CheckoutEventName,
  props?: Record<string, string | number | boolean | null | undefined>
) {
  if (typeof window === 'undefined') return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

  try {
    posthog.capture(event, {
      app: 'hellas-aalborg-web',
      ...props,
    });
  } catch {
    // Μην μπλοκάρεις ποτέ το checkout flow
  }
}
