"use server";

import { createOrder, OrderError } from "../../lib/orders";
import { getVerifiedUser } from "../../lib/profile";

export async function submitOrder(orderId: string, form: FormData, items: unknown) {
  try {
    const user = await getVerifiedUser();
    if (!user) return { error: "Logga in igen för att slutföra beställningen." };

    const id = await createOrder({ id: user.userId, email: user.email }, orderId, {
      name: String(form.get("name") ?? ""),
      address: String(form.get("address") ?? ""),
      postalCode: String(form.get("postalCode") ?? ""),
      city: String(form.get("city") ?? ""),
    }, items);
    return { id };
  } catch (error) {
    if (error instanceof OrderError) return { error: error.message };
    console.error("Could not place order", error);
    return { error: "Beställningen kunde inte slutföras. Försök igen." };
  }
}
