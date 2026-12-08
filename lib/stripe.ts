import "server-only";

// Temporary stub - Stripe integration is in progress
// This module is disabled due to merge conflicts with Rasmus's branch

export class CheckoutSessionRejected extends Error {}
export class CheckoutPaymentCompleted extends Error {}

export async function createCheckoutSession() {
  throw new Error("Stripe checkout is temporarily unavailable");
}

export async function expireOwnedCheckoutSession() {
  throw new Error("Stripe is temporarily unavailable");
}

export async function reconcileExpiredStripeReservations() {
  throw new Error("Stripe is temporarily unavailable");
}

export async function listActiveStripeOrders() {
  return [];
}

export async function reconcileExpiredCustomerOrders() {
  return [];
}

