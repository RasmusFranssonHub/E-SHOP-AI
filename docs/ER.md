# SOLÉ Studio – Entity Relationship Diagram

## 1. Overview

SOLÉ Studio uses PostgreSQL through Supabase.

The database contains six application tables:

1. categories
2. products
3. profiles
4. orders
5. order_items
6. stock_reservations

Supabase Auth manages authentication. The profiles table stores additional customer information.

Etapp 2 adds Stripe Hosted Checkout and temporary stock reservations. The database remains the source of truth for product prices and stock.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : has
    profiles ||--o{ orders : places
    categories ||--o{ products : contains
    orders ||--|{ order_items : contains
    products ||--o{ order_items : references
    orders ||--o{ stock_reservations : has
    products ||--o{ stock_reservations : reserved_for

    categories {
        uuid id PK
        text name UK
        text description
    }

    products {
        uuid id PK
        uuid category_id FK
        text name
        text description
        numeric price
        text image_url
        integer stock
        boolean is_active
        timestamptz created_at
    }

    profiles {
        uuid id PK,FK
        text full_name
        text address
        text postal_code
        timestamptz created_at
    }

    orders {
        uuid id PK
        uuid user_id FK
        text customer_name
        text email
        numeric total_amount
        text status
        text delivery_address
        text postal_code
        text city
        text stripe_checkout_session_id UK
        timestamptz created_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        text product_name
        numeric unit_price
        integer quantity
    }

    stock_reservations {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        integer quantity
        timestamptz expires_at
        text status
        timestamptz created_at
    }
```

## 3. Table Definitions

### 3.1 categories

Stores the product categories.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| name | TEXT | NOT NULL, UNIQUE |
| description | TEXT | NULL |

Example categories:
- Floral
- Woody
- Sweet

### 3.2 products

Stores all products available in the shop.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| category_id | UUID | NOT NULL, foreign key to categories(id) |
| name | TEXT | NOT NULL |
| description | TEXT | NOT NULL |
| price | NUMERIC(10,2) | NOT NULL, CHECK price >= 0 |
| image_url | TEXT | NOT NULL |
| stock | INTEGER | NOT NULL, CHECK stock >= 0 |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

Each product belongs to one category. A category can contain multiple products.

Etapp 2 rules:
- The database remains the authoritative source for product prices and stock.
- Algolia is used for product search and must not be treated as the authoritative source for current prices or stock.
- Inactive products must not be available for new purchases.
- Product stock is decreased only after successful payment has been confirmed and the order has been transitioned to paid.

### 3.3 profiles

Stores additional information about registered customers.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key, foreign key to auth.users(id) |
| full_name | TEXT | NOT NULL |
| address | TEXT | NULL |
| postal_code | TEXT | NULL |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

Each profile belongs to one Supabase Auth user.

The profile ID must match the authenticated user's ID.

A profile can have multiple orders.

### 3.4 orders

Stores customer orders.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | NOT NULL, foreign key to profiles(id) |
| customer_name | TEXT | NOT NULL |
| email | TEXT | NOT NULL |
| total_amount | NUMERIC(10,2) | NOT NULL, CHECK total_amount >= 0 |
| status | TEXT | NOT NULL, DEFAULT 'pending' |
| delivery_address | TEXT | NOT NULL |
| postal_code | TEXT | NOT NULL |
| city | TEXT | NOT NULL |
| stripe_checkout_session_id | TEXT | NULL, UNIQUE |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| confirmation_email_sent_at | TIMESTAMPTZ | NULL |

Each order belongs to one customer.

A customer can have multiple orders.

The delivery address is stored in the order to preserve the address used at purchase time. The customer's name, email address, postal code and city are also stored with the order as the checkout details used at purchase time.

The `stripe_checkout_session_id` field is added in Etapp 2. It stores the Stripe Checkout Session ID associated with the order. It must be unique when populated.

Allowed order statuses:

- `pending` – The order has been created but payment has not been confirmed.
- `paid` – Stripe has confirmed successful payment.
- `cancelled` – The Stripe Checkout Session has expired and the order's active stock reservations have been released.

Rules:
- New orders must have the status `pending`.
- An order must only become `paid` after a valid Stripe webhook has been verified and processed.
- The Stripe success/return page must never update the order status.
- A customer can only access their own orders.
- An expired checkout session must not cancel an order that is already paid.

### 3.5 order_items

Stores the products included in each order.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| order_id | UUID | Foreign key to orders(id) |
| product_id | UUID | Foreign key to products(id) |
| product_name | TEXT | NOT NULL |
| unit_price | NUMERIC(10,2) | NOT NULL, CHECK unit_price >= 0 |
| quantity | INTEGER | NOT NULL, CHECK quantity > 0 |

Each order item belongs to one order.

Each order item references one product.

Product names and prices are stored as snapshots to preserve historical order information.

### 3.6 stock_reservations

**New table in Etapp 2.**

Stores temporary stock reservations while a customer completes Stripe Hosted Checkout.

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| order_id | UUID | NOT NULL, foreign key to orders(id) |
| product_id | UUID | NOT NULL, foreign key to products(id) |
| quantity | INTEGER | NOT NULL, CHECK quantity > 0 |
| expires_at | TIMESTAMPTZ | NOT NULL |
| status | TEXT | NOT NULL, DEFAULT 'reserved' |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

Allowed reservation statuses:

- `reserved` – Stock is temporarily reserved while payment is pending.
- `consumed` – The reservation has been used after successful payment.
- `released` – The reservation has been released and is no longer active.

Rules:
- A reservation is created for each product in a pending order.
- A reservation is valid for 30 minutes.
- Each reservation belongs to one order and one product.
- When payment succeeds, the reservation is marked as `consumed`.
- When Stripe reports that the Checkout Session has expired, the reservation is marked as `released`.
- A reservation must not be released if its order has already been paid.
- Reservation updates must be idempotent so repeated webhook events cannot consume or release the same reservation more than once.

## 4. Relationships

| Relationship | Type | Description |
|---|---|---|
| auth.users → profiles | 1:1 | Each user has one profile |
| categories → products | 1:N | A category contains multiple products |
| profiles → orders | 1:N | A customer can place multiple orders |
| orders → order_items | 1:N | An order contains multiple order items |
| products → order_items | 1:N | A product can appear in multiple order items |
| orders → stock_reservations | 1:N | An order can have multiple stock reservations |
| products → stock_reservations | 1:N | A product can have multiple stock reservations over time |

## 5. Database Rules

- Product prices cannot be negative.
- Product stock cannot be negative.
- Order item quantities must be greater than zero.
- Reservation quantities must be greater than zero.
- Product names and prices must be saved as historical snapshots in order_items.
- Orders must store the delivery address used at purchase time.
- Product records referenced by historical order items must not be physically deleted.
- Inactive products must not be available for new purchases.
- Product prices and stock must be checked on the server.
- Order creation and reservation creation must happen atomically.
- Payment confirmation, stock deduction and reservation consumption must happen atomically.
- An order can only transition from `pending` to `paid` once.
- Expired reservations must not reduce available stock.
- Each customer can only access their own profile and orders.
- Repeated Stripe webhook events must not cause duplicate stock deductions.
- Available stock for each product must be calculated as `products.stock` minus the sum of `quantity` for that product's active stock reservations.
- A reservation is active when its status is `reserved` and its `expires_at` timestamp is in the future.
- Expired reservations must not reduce available stock, even if their status has not yet been changed from `reserved`.
- The server must calculate available stock and create the reservation atomically in the same database transaction to prevent overselling.
- The transaction must lock the relevant product rows while checking and creating reservations (for example, with `SELECT ... FOR UPDATE`).
- A new reservation must not be created if the requested quantity exceeds the calculated available stock.

## 6. Authentication and Security

Supabase Auth manages user authentication.

The profiles table references auth.users through its id column.

Row Level Security should protect customer-specific information.

Customers may:
- Read their own profile.
- Update their own profile.
- Read their own orders.
- Read order items belonging to their own orders.

Product and category data can be publicly readable.

Important:
- postgres.js is used only on the server.
- Database credentials must never be exposed to the browser.
- Server-side order operations must verify the authenticated user.
- Ownership must be checked explicitly when using privileged database connections.
- A privileged database connection must not be assumed to enforce end-user RLS.
- Stripe webhook signatures must be verified before processing payment events.
- Stripe secret keys and webhook secrets must only be available on the server.
- The browser must never be trusted for product prices, order totals or stock values.

## 7. Order and Payment Flow

When a customer starts checkout:

1. Verify the authenticated user.
2. Validate the submitted product IDs and quantities.
3. Fetch current product prices and stock from the database.
4. Verify that products are active.
5. In a database transaction, lock the relevant product rows and calculate available stock for each product as `products.stock` minus the sum of active reservations (`status = 'reserved'` and `expires_at > NOW()`).
6. Reject checkout if any requested quantity exceeds the calculated available stock.
7. Calculate the order total on the server using prices from the database.
8. Create the order with status `pending`.
9. Create stock reservations for the order, with an expiry time 30 minutes in the future.
10. Commit the order and reservations in the same database transaction.
11. Create a Stripe Hosted Checkout Session using database prices and quantities.
12. Store the Stripe Checkout Session ID on the order.
13. Redirect the customer to Stripe Checkout.
14. Create order_items using product names, prices and quantities fetched from the database. Save them as snapshots in the same database transaction.

If creating the Stripe Checkout Session fails after the order and reservations have been committed, release the reservations and ensure the order cannot remain as an active pending checkout without a valid session.

When Stripe confirms successful payment:

1. Receive the Stripe webhook.
2. Verify the webhook signature.
3. Identify the corresponding order.
4. If the order is still `pending`, update the order to `paid`.
5. Decrease product stock.
6. Mark the order's active reservations as `consumed`.
7. Commit the payment and stock changes in one database transaction.
8. Only if this webhook caused the order to transition from `pending` to `paid`, trigger the confirmation email and update the product's Algolia stock information. A failure in either integration must be logged and must not prevent the other integration from running.

The payment, stock and reservation operations must be idempotent. Repeated webhook events must not decrease stock, consume reservations or send automatic confirmation emails more than once. Database transaction failures must return an error response so Stripe can retry the webhook.

When a Stripe Checkout Session expires:

1. Receive and verify the Stripe webhook.
2. Identify the corresponding order.
3. If the order is still `pending`, update its status to `cancelled`.
4. Mark its active reservations as `released`.
5. Do not release reservations belonging to an already paid order.

If payment is unsuccessful or expires, the customer's shopping cart must remain available.

The Stripe return page must read the order status from the database. It must never mark an order as paid by itself.

## 8. Database Implementation

The database schema will be implemented in:

`db/setup.sql`

The SQL file should contain:
- Table creation.
- Primary keys.
- Foreign keys.
- Constraints.
- Indexes where appropriate.
- Row Level Security policies.
- Required database functions or triggers.
- Example categories and products.
- The `stock_reservations` table and its constraints.
- The unique constraint for `orders.stripe_checkout_session_id`.

