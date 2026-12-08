
# SOLÉ Studio – Etapp 2 Orders Tickets

**Owner:** Rasmus  
**Area:** Orders / Stripe  
**Integration:** Stripe Hosted Checkout  
**Branch:** feat-stage2-stripe

De tidigare ticketsen ORDERS-01 till ORDERS-04 tillhör Etapp 1 och är klara. Dessa tickets gäller endast Etapp 2.

---

## ORDERS-05: Create Pending Order and Reserve Stock

### Goal
Create a pending order in the database and reserve the requested product quantities before starting the payment process.

### Requirements
- Verify that the customer is authenticated.
- Verify the customer identity on the server.
- Validate submitted product IDs and quantities.
- Fetch current product names, prices and stock from PostgreSQL.
- Never trust prices, totals or stock values sent by the browser.
- Verify that products are active.
- Calculate the order total on the server.
- Create the order with status `pending`.
- Create order items with historical product name and unit price snapshots.
- Create stock reservations connected to the order and products.
- Set reservation expiration to 30 minutes after creation.
- Perform order creation and stock reservation atomically.
- If any operation fails, roll back the transaction.
- Do not clear the cart before the order and reservation have been created successfully.
- Calculate available stock as products.stock minus the sum of active reservations for each product.
- An active reservation has status `reserved` and an `expires_at` value later than the current time.
- Reject the order if the requested quantity exceeds available stock.
- Perform availability checks and reservation creation atomically, using appropriate database row locking to prevent overselling.

### Acceptance Criteria
- An authenticated customer can create a pending order.
- Order totals are calculated from database prices.
- Invalid quantities and unavailable products are rejected.
- Each reservation references the correct order and product.
- Reservations expire after 30 minutes.
- Failed order creation does not leave partial reservations.
- Customer cannot create an order for another user.

---

## ORDERS-06: Create Stripe Checkout Session

### Goal
Create a Stripe Hosted Checkout Session for an existing pending order.

### Requirements
- Use Stripe test mode during development.
- Create the Checkout Session on the server.
- Retrieve the order and its items from the database.
- Use server-side order prices and quantities.
- Never trust payment amounts supplied by the browser.
- Associate the Stripe Checkout Session with the internal order.
- Include the internal order ID in Stripe metadata.
- Store the Stripe Checkout Session ID on the order.
- Configure success and cancel return URLs.
- Use the existing 30-minute reservation period.
- If session creation fails, handle the pending order and its stock reservation safely.
- If Stripe Checkout Session creation fails, release the order's active reservations and mark the pending order as cancelled.
- Do not leave active stock reservations without a valid Stripe Checkout Session.

### Acceptance Criteria
- A valid pending order can receive a Stripe Checkout Session.
- The Stripe session is connected to the correct internal order.
- The amount charged matches the server-calculated order total.
- No secret Stripe key is exposed to the browser.
- A failed session creation does not leave an unmanaged reservation.

---

## ORDERS-07: Redirect to Stripe Hosted Checkout

### Goal
Redirect the customer to Stripe's hosted payment page.

### Requirements
- Use Stripe Hosted Checkout.
- Return the Checkout Session URL from the server.
- Redirect the customer to the Stripe-hosted page.
- Show a useful error if the session cannot be created.
- Prevent redirecting to an arbitrary URL supplied by the browser.
- Keep the shopping cart available throughout the payment process.
- Clear the shopping cart only after the order is confirmed as paid.
- Do not clear the cart when the customer returns through the cancel URL or when payment fails.

### Acceptance Criteria
- Customer is redirected to Stripe Checkout.
- Customer can see the correct order amount.
- Failed redirects show a useful error.
- The application does not expose Stripe secret credentials.

---

## ORDERS-08: Handle Stripe Webhook

### Goal
Process Stripe payment events securely and update the order and stock.

### Requirements
- Receive Stripe webhook events through a server-side route.
- Verify the Stripe webhook signature using the webhook signing secret.
- Reject invalid signatures with HTTP 400.
- Handle successful Checkout Session completion.
- Identify the internal order using trusted Stripe session metadata.
- Update the order to `paid`.
- Decrease product stock and consume the corresponding reservations.
- Perform order status and stock changes in one database transaction.
- Ensure webhook processing is idempotent.
- Repeated webhook events must not decrease stock more than once.
- Run customer email and Algolia stock updates only after the transaction successfully changes the order to paid.
- Email and Algolia failures must be logged but must not undo a successful payment.
- Return HTTP 500 for retryable database failures so Stripe can retry.
- Return HTTP 200 after successful processing.
- Verify that Stripe confirms the payment as paid before updating the internal order to `paid`.
- Verify that the Stripe Checkout Session ID matches the session ID stored on the internal order.
- Only decrease stock if the order successfully transitions from `pending` to `paid`.

### Acceptance Criteria
- Invalid webhook signatures are rejected.
- A successful payment changes the order to `paid`.
- Product stock is decreased exactly once.
- Reservations are marked as consumed.
- Repeated webhook delivery does not duplicate stock changes.
- Email and Algolia failures do not reverse a paid order.
- Database failures allow Stripe to retry the webhook.

---

## ORDERS-09: Handle Expired Checkout Session

### Goal
Release reserved stock when a Stripe Checkout Session expires without successful payment.

### Requirements
- Handle Stripe's `checkout.session.expired` event.
- Verify the webhook signature.
- Identify the related internal order.
- Change the order from `pending` to `cancelled`.
- Release the order's active stock reservations.
- Do not release stock if the order has already been paid.
- Ensure repeated expiration events do not release stock more than once.
- Keep the reservation period at 30 minutes.
- A customer returning through the cancel URL must not by itself be treated as proof that the payment session has expired.

### Acceptance Criteria
- An expired session cancels the pending order.
- Reserved stock becomes available again.
- A paid order cannot be cancelled by a late expiration event.
- Repeated expiration events do not release stock more than once.
- The customer's cart remains available after an unsuccessful payment.

---

## ORDERS-10: Payment Confirmation and Order Status

### Goal
Show the customer the result of the payment using the authoritative order status stored in the database.

### Requirements
- Provide a payment confirmation/return page.
- Retrieve order status from the database.
- Verify that the authenticated customer owns the order.
- Never mark an order as paid from the success URL.
- Treat the Stripe webhook as the authoritative source for payment completion.
- Show a pending state if the webhook has not yet updated the order.
- Show a clear success state when the order is paid.
- Show an appropriate unsuccessful or cancelled state when the order is cancelled.
- Do not expose another customer's order details.

### Acceptance Criteria
- Customer can view their own payment result.
- Another customer cannot access the order.
- Visiting the success URL does not change order status.
- Payment status comes from the database.
- The page handles delayed webhook processing.
