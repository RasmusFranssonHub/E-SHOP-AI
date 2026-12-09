"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { applyPaidCheckout } from "../../cart/cart-store";
import styles from "./page.module.css";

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
    return <p className={styles.orderNumber}>Order number: {orderId}</p>;
  }
  if (status === "cancelled") {
    return <p className={styles.message}>Your cart is still saved.</p>;
  }
  return (
    <>
      <p className={styles.message}>
        We are waiting for payment confirmation. Check again if confirmation is delayed.
      </p>
      <button
        className={styles.button}
        type="button"
        onClick={() => router.refresh()}
      >
        Refresh status
      </button>
    </>
  );
}
