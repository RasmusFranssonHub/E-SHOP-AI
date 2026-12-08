"use server";

import { createOrder, OrderError } from "../../lib/orders";
import { getVerifiedUser } from "../../lib/profile";
import { sendOrderConfirmation } from "../../lib/email-adapter";

export async function submitOrder(orderId: string, form: FormData, items: unknown) {
  try {
    const user = await getVerifiedUser();
    if (!user) return { error: "Logga in igen för att slutföra beställningen." };

    const orderResult = await createOrder({ id: user.userId, email: user.email }, orderId, {
      name: String(form.get("name") ?? ""),
      address: String(form.get("address") ?? ""),
      postalCode: String(form.get("postalCode") ?? ""),
      city: String(form.get("city") ?? ""),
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

// Temporary stub - Stripe integration disabled due to merge conflicts
export async function beginStripeCheckout() {
  throw new Error("Stripe checkout is temporarily unavailable - integration in progress");
}
