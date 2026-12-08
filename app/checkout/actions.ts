"use server";

import { createOrder, createPendingOrder, OrderError, UnresolvedStripeReservationError } from "../../lib/orders";
import { CheckoutSessionRejected, createCheckoutSession, reconcileExpiredStripeReservations } from "../../lib/stripe";
import { getVerifiedUser } from "../../lib/profile";

export async function submitOrder(orderId: string, form: FormData, items: unknown) {
  return submit(createOrder, orderId, form, items);
}

export async function submitPendingOrder(orderId: string, form: FormData, items: unknown) {
  return submit(createPendingOrder, orderId, form, items);
}

async function submit(saveOrder: typeof createOrder, orderId: string, form: FormData, items: unknown) {
  try {
    const user = await getVerifiedUser();
    if (!user) return { error: "Logga in igen för att slutföra beställningen." };

    const customer = { id: user.userId, email: user.email };
    const delivery = {
      name: String(form.get("name") ?? ""),
      address: String(form.get("address") ?? ""),
      postalCode: String(form.get("postalCode") ?? ""),
      city: String(form.get("city") ?? ""),
    };

    try {
      return { id: await saveOrder(customer, orderId, delivery, items) };
    } catch (error) {
      if (!(error instanceof UnresolvedStripeReservationError) || saveOrder !== createPendingOrder) {
        throw error;
      }
      // The first reservation transaction has rolled back. Check Stripe before
      // trying again so no database locks are held during network calls.
      await reconcileExpiredStripeReservations(error.productIds);
      return { id: await saveOrder(customer, orderId, delivery, items) };
    }
  } catch (error) {
    if (error instanceof OrderError) return { error: error.message };
    console.error("Could not place order", error);
    return { error: "Beställningen kunde inte slutföras. Försök igen." };
  }
}


export async function beginStripeCheckout(orderId: string, form: FormData, items: unknown) {
  const order = await submitPendingOrder(orderId, form, items);
  if (!order.id) return { error: order.error };

  try {
    const { url } = await createCheckoutSession(order.id);
    return { url };
  } catch (error) {
    if (error instanceof OrderError) {
      return { error: error.message, restart: error instanceof CheckoutSessionRejected };
    }
    console.error("Could not start Stripe Checkout", error instanceof Error ? error.name : "UnknownError");
    return { error: "Betalningssidan kunde inte öppnas. Försök igen. Din varukorg finns kvar." };
  }
}
