# SOLÉ Studio – Product Requirements Document

## 1. Project Overview

SOLÉ Studio is a minimalist e-commerce website that sells scented candles.

The website provides a simple and warm shopping experience inspired by Scandinavian design.

Customers can browse products, filter products by category, view product details, add products to a shopping cart, register, log in, place orders and view their order history.

## 2. Project Goals

The goals of this project are to:

- Build a functional e-commerce website using Next.js.
- Create a simple and intuitive shopping experience.
- Allow customers to purchase scented candles.
- Provide customer registration and authentication.
- Store products, customer information and orders in Supabase.
- Create a responsive and consistent design.
- Divide development work between three group members.

## 3. Target Users

The target users are customers who want to browse and purchase scented candles online.

The website should be easy to navigate for both new and returning customers.

## 4. Technology Stack

- Next.js 16.4.6
- TypeScript
- Next.js App Router
- Supabase PostgreSQL
- Supabase Auth
- postgres.js
- DATABASE_URL
- Figma for design

## 5. Functional Requirements

### 5.1 Homepage

The homepage must:

- Display the SOLÉ Studio logo.
- Display a navigation header.
- Include a welcome section with a Shop Now button.
- Display selected products.
- Provide navigation to the product catalog.
- Include a footer.

### 5.2 Product Catalog

Customers must be able to:

- View all active products.
- See product images, names and prices.
- Filter products by category.
- Select All Products to remove the category filter.
- Open individual product pages.

### 5.3 Product Details

Each product page must display:

- Product image.
- Product name.
- Product description.
- Product price.
- Available stock.
- Quantity selector.
- Add to Cart button.

Customers must not be able to add more products than are available in stock.

### 5.4 Shopping Cart

The shopping cart must:

- Store cart contents in localStorage.
- Allow customers to add products.
- Allow customers to change product quantities.
- Allow customers to remove products.
- Display the total price.
- Display an empty cart state.
- Preserve cart contents after page reloads.

Product prices stored in localStorage must never be treated as authoritative.


### 5.5 Checkout and Payment

The checkout page must:

- Require an authenticated customer.
- Allow customers to enter their name, delivery address and postal code.
- Display an order summary.
- Display the order total.
- Validate current product prices and stock on the server.
- Create an order with the initial status `pending`.
- Create order items using historical product names and prices.
- Reserve the required product stock for 30 minutes.
- Create a Stripe Checkout Session linked to the internal order.
- Redirect the customer to Stripe Hosted Checkout.
- Keep the shopping cart if payment is unsuccessful.
- Handle payment confirmation through Stripe webhooks.
- Display payment status based on the database.
- Allow customers to view their order confirmation.

The server must calculate all prices and totals using database values.

The application must never trust payment status from the success URL.


### 5.6 Registration and Login

Customers must be able to:

- Register using an email address and password.
- Log in using an email address and password.
- Request a password reset email and set a new password after opening the recovery link.
- Log out.

Supabase Auth handles authentication.

### 5.7 Customer Profile

Authenticated customers must be able to:

- View their profile.
- View their name and email address.
- View their delivery address and postal code.
- Update their profile information.
- View their own order history.

Customers must only be able to access their own profile and orders.

### 5.8 Order History

Customers must be able to:

- View their previous orders.
- See the order date.
- See the order status.
- See the total amount.
- See the products included in each order.


### 5.9 Stripe Payment Integration

SOLÉ Studio uses Stripe Hosted Checkout for payment processing.

Requirements:

- Stripe Checkout Sessions must be created server-side.
- Every Checkout Session must be linked to an internal order.
- Orders must exist with status `pending` before a Checkout Session is created.
- Stripe test mode must be used during development.
- Stripe secret keys must never be exposed to the browser.
- Stripe webhook signatures must be verified.
- Successful payments must update the order status to `paid`.
- Expired Checkout Sessions must update pending orders to `cancelled`.
- Repeated webhook events must not cause duplicate stock deductions.
- The Stripe webhook is the authoritative source of payment status.
- Refunds are handled manually through the Stripe Dashboard.

### 5.10 Product Search (Algolia)

Customers can search active products on the `/search` page. Search results show
three products per page and provide pagination.

Requirements:

- Product search must use Algolia.
- The `npm run algolia:sync` script must send all active products from the
  database to the configured Algolia index.
- After a successful payment, the Stripe webhook flow must update the affected
  product stock in Algolia.
- Algolia keys must remain server-side.


## 6. Main User Flows

### 6.1 Shopping Flow

1. Customer visits the homepage.
2. Customer opens the product catalog.
3. Customer filters products by category.
4. Customer opens a product.
5. Customer selects a quantity.
6. Customer adds the product to the cart.
7. Customer opens the shopping cart.
8. Customer proceeds to checkout.
9. Customer logs in or registers if necessary.
10. Customer enters delivery information.
11. Customer reviews the order.
12. Customer places the order.
13. Customer receives an order confirmation.
14. Customer can view the order in their profile.

### 6.2 Authentication Flow

1. Customer opens the login or registration page.
2. Customer enters their credentials.
3. Supabase Auth handles authentication.
4. The application identifies the authenticated customer.
5. The customer can access protected pages.

## 7. Database Requirements

The database uses PostgreSQL through Supabase.


The database contains six main application tables:

- categories
- products
- profiles
- orders
- order_items
- stock_reservations

Supabase Auth manages customer authentication.

The `stock_reservations` table stores product stock reservations
connected to orders.

Each reservation has an expiration time of 30 minutes.

The detailed database structure and relationships are documented
in `docs/ER.md`.


## 8. Security Requirements

- Use Supabase Auth for authentication.
- Protect customer-specific information.
- Use appropriate Row Level Security policies.
- Verify authenticated users on protected server operations.
- Verify record ownership.
- Never expose database credentials or secret keys in browser code.
- Use postgres.js only on the server.
- Validate important input on the server.
- Never trust prices or order totals submitted by the browser.
- Verify product stock before creating orders.
- Create orders and update stock atomically.
- Verify Stripe webhook signatures before processing events.
- Keep Stripe secret keys server-side.
- Never trust the Stripe success URL as proof of payment.
- Verify that customers own the orders they access.
- Process payment status and stock changes atomically.
- Handle repeated webhook events idempotently.


## 9. Design Requirements

The website follows the SOLÉ Studio visual identity, inspired by minimalist premium candle brands.

### Brand Identity

Brand name: SOLÉ Studio

Slogan: A little warmth, every day.

### Color Palette

White: #FFFFFF – Main background and product cards.

Light Gray: #D8D8D8 – Hero background and image areas.

Soft Gray: #F3F3F1 – Secondary backgrounds.

Charcoal: #222222 – Main text, headings and logo.

Muted Gray: #777777 – Secondary text and subtle details.

### Typography

Cormorant Garamond for the logo and elegant headings.

Inter for navigation, body text, product information, forms and buttons.

### Navigation

The website uses a consistent single-row header across all pages:

Left: SHOP

Center: SOLÉ Studio logo

Right: Search icon, ACCOUNT and CART

The header includes a SEARCH link to `/search`; no secondary navigation menu is required.

### Design Principles

Minimalist and premium visual appearance.

White and neutral gray backgrounds.

Dark typography with clear visual hierarchy.

Elegant serif typography combined with clean sans-serif text.

Large product images with minimal decoration.

Simple layouts with generous whitespace.

Thin dividers and restrained borders.

Consistent product cards, buttons and forms.

Responsive desktop and mobile layouts.

### Page Layout

Homepage: Large hero image, welcome section, Shop Now button and selected products.

Product catalog: Product grid with category filtering.

Product details: Large product image and product information displayed side by side.

Shopping cart: Clean layout showing products, quantities and total price.

Checkout: Customer information form and order summary.

Login and registration: Minimalist forms.

Customer profile: Clear presentation of customer information.

Order history: Simple and readable order list.

The approved Figma design is the primary visual reference for implementation. Only minor adjustments should be made when necessary to support responsiveness and functionality.

## 10. Out of Scope

The following features are not included:

- Admin dashboard.
- Shipping provider integration.
- Product reviews.
- Wishlist.
- Advanced search.
- Advanced filtering.
- Product variants.
- Discount codes.
- Social login.
- Automated refund management.
- Custom payment interface outside Stripe Hosted Checkout.

## 11. Acceptance Criteria

The project is considered complete when:

- Customers can browse active products.
- Customers can filter products by category.
- Customers can view product details.
- Customers can add products to the shopping cart.
- Customers can update and remove cart items.
- Cart contents persist after page reloads.
- Customers can register and log in.
- Customers can update their profile.
- Authenticated customers can place orders.
- Orders and order items are saved in Supabase.
- Product stock is updated correctly.
- Customers can view their own order history.
- Customer information is protected.
- The website works on desktop and mobile.
- Required integration tests pass.
- `npm run build` completes successfully.
- The project can be started using the README instructions.
- Customers can complete payment through Stripe Hosted Checkout.
- Orders are created with pending status before payment.
- Product stock is reserved for 30 minutes.
- Successful Stripe payments update orders to paid.
- Expired Checkout Sessions cancel pending orders.
- Expired reservations release the reserved stock.
- Repeated webhooks do not cause duplicate stock deductions.
- Customers can only access their own payment and order information.
- Stripe secret keys are never exposed to the browser.
