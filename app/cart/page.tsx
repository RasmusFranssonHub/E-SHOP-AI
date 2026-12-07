import { getVerifiedUser } from "../../lib/profile";
import { listActiveStripeOrders } from "../../lib/orders";
import ActivePayments from "../checkout/active-payments";
import Cart from "./cart";
import PendingPaymentDialog from "./pending-payment-dialog";

export default async function CartPage({ searchParams }: {
  searchParams: Promise<{ paymentError?: string }>;
}) {
  const user = await getVerifiedUser();
  const active = user ? await listActiveStripeOrders(user.userId) : [];
  const { paymentError } = await searchParams;

  return (
    <Cart checkoutBlocked={active.length > 0}>
      {active.length > 0 && (
        <PendingPaymentDialog>
          <ActivePayments orders={active} inCart error={paymentError} />
        </PendingPaymentDialog>
      )}
    </Cart>
  );
}
