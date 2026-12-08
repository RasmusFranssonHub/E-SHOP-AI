import Stripe from "stripe";
// Stripe webhook functions temporarily disabled due to merge conflict with Rasmus's branch
// import { confirmStripePayment, releaseExpiredStripeOrder } from "../../../../lib/orders";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // Webhook temporarily unavailable - merge conflict resolution in progress
  // Please contact Rasmus about Stripe integration status
  return new Response("Webhook unavailable - under maintenance.", { status: 503 });
}
