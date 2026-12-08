"use server";

import { createOrder, createPendingOrder, OrderError, UnresolvedStripeReservationError } from "../../lib/orders";
import { CheckoutSessionRejected, createCheckoutSession, reconcileExpiredStripeReservations } from "../../lib/stripe";
import { getVerifiedUser } from "../../lib/profile";
import { sendOrderConfirmation } from "../../lib/email-adapter";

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
    const orderResult = await createOrder({ id: user.userId, email: user.email }, orderId, {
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
    }, items);

    // Send order confirmation email
    const emailResult = await sendOrderConfirmation({
      orderId: orderResult.orderId,
      customerEmail: orderResult.customerEmail,
      customerName: orderResult.customerName,
      orderDate: new Date().toLocaleDateString("sv-SE"),
      items: orderResult.items.map((item) => ({
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice.replace(".", "")) / 100,
      })),
      subtotal: Number(orderResult.totalAmount),
      tax: 0,
      total: Number(orderResult.totalAmount),
      deliveryAddress: {
        street: orderResult.deliveryAddress,
        postalCode: orderResult.postalCode,
        city: orderResult.city,
      },
    });

    if (!emailResult.success) {
      console.warn("Order confirmation email failed to send:", emailResult.error);
      // Note: Order was created successfully, email is non-critical
    }

    return { id: orderResult.orderId };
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
