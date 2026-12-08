"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { applyPaidCheckout } from "../../cart/cart-store";

export default function PaymentStatus({ orderId, status, items }: {
  orderId: string;
  status: string;
  items: { id: string; quantity: number }[];
}) {
  const router = useRouter();

  useEffect(() => {
    if (status === "paid") applyPaidCheckout(orderId, items);
  }, [orderId, status, items]);

  useEffect(() => {
    if (status !== "pending") return;
    let remaining = 10;
    const timer = window.setInterval(() => {
      router.refresh();
      if (--remaining === 0) window.clearInterval(timer);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [orderId, status, router]);

  if (status === "paid") {
    return <><h2>Betalningen är bekräftad</h2><p>Ordernummer: {orderId}</p></>;
  }
  if (status === "cancelled") {
    return <><h2>Beställningen avbröts</h2><p>Din varukorg finns kvar.</p></>;
  }
  return (
    <>
      <h2>Vi väntar på betalningsbekräftelse</h2>
      <p>Kontrollera statusen igen om bekräftelsen dröjer.</p>
      <button type="button" onClick={() => router.refresh()}>Uppdatera status</button>
    </>
  );
}
