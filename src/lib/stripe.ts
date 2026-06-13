import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;

// When no Stripe secret key is configured we run in MOCK mode: the checkout
// flow short-circuits and bookings are marked paid immediately so the whole
// app remains demoable without real keys.
export const isStripeConfigured = Boolean(key && key.startsWith("sk_"));

// Let the SDK use its pinned API version to avoid coupling to a literal that
// changes between Stripe library releases.
export const stripe = isStripeConfigured ? new Stripe(key as string) : null;

export function getPublishableKey(): string {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
}
