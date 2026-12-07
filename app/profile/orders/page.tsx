import { redirect } from "next/navigation";
import { getOrderHistory } from "../../../lib/orders";
import { getVerifiedUser } from "../../../lib/profile";
import { reconcileExpiredCustomerOrders } from "../../../lib/stripe";
import AccountLayout from "../account-layout";
import styles from "../account.module.css";

const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Europe/Stockholm" });
const money = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", minimumFractionDigits: 0 });

export default async function OrderHistoryPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=orders");

  await reconcileExpiredCustomerOrders(user.userId);
  const orders = await getOrderHistory({ id: user.userId, email: user.email });

  return (
    <AccountLayout active="orders">
      <h1>ORDER HISTORY</h1>
      {orders.length === 0 ? <p>You have no orders yet.</p> : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">ORDER NO.</th><th scope="col">DATE</th><th scope="col">ITEMS</th><th scope="col">TOTAL</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><span title={order.id}>#{order.id.slice(0, 8).toUpperCase()}</span><small>{order.status}</small></td>
                  <td><time dateTime={order.created_at.toISOString()}>{date.format(order.created_at)}</time></td>
                  <td><ul>{order.items.map((item, index) => <li key={index}>{item.product_name} ({item.quantity})</li>)}</ul></td>
                  <td>{money.format(Number(order.total_amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AccountLayout>
  );
}
