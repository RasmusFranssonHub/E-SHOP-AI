![ER-diagram](image.png)

# SOLÉ Studio – Entity Relationship Diagram

## 1. Overview

SOLÉ Studio uses PostgreSQL through Supabase.

The database contains five application tables:

1. categories
2. products
3. profiles
4. orders
5. order_items

Supabase Auth manages authentication. The profiles table stores additional customer information.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : has
    profiles ||--o{ orders : places
    categories ||--o{ products : contains
    orders ||--|{ order_items : contains
    products ||--o{ order_items : references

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
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

Each order belongs to one customer.

A customer can have multiple orders.

The delivery address is stored in the order to preserve the address used at purchase time.
The customer's name, email address, postal code and city are also stored with the order as the checkout details used at purchase time.

Allowed initial order status:
- pending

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

## 4. Relationships

| Relationship | Type | Description |
|---|---|---|
| auth.users → profiles | 1:1 | Each user has one profile |
| categories → products | 1:N | A category contains multiple products |
| profiles → orders | 1:N | A customer can place multiple orders |
| orders → order_items | 1:N | An order contains multiple order items |
| products → order_items | 1:N | A product can appear in multiple order items |

## 5. Database Rules

- Product prices cannot be negative.
- Product stock cannot be negative.
- Order item quantities must be greater than zero.
- Product names and prices must be saved as historical snapshots in order_items.
- Orders must store the delivery address used at purchase time.
- Product records referenced by historical order items must not be physically deleted.
- Inactive products must not be available for new purchases.
- Product prices and stock must be checked on the server.
- Order creation and stock updates must happen atomically.
- Each customer can only access their own profile and orders.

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

## 7. Order Creation

When a customer places an order:

1. Verify the authenticated user.
2. Validate the submitted product IDs and quantities.
3. Fetch current product prices and stock from the database.
4. Verify that products are active.
5. Calculate the order total on the server.
6. Create the order.
7. Create the order items using historical product names and prices.
8. Update product stock.
9. Commit all changes in one database transaction.

If any operation fails, the transaction must be rolled back.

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