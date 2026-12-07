"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./orders.module.css";

export default function PendingPaymentDialog({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.paymentDialog}
      aria-labelledby="active-payments"
      onCancel={(event) => event.preventDefault()}
    >
      {children}
    </dialog>
  );
}
