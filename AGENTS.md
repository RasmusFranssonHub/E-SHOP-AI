# AGENTS.md

# SOLÉ Studio – AI Agent Instructions

## 1. Project Overview

SOLÉ Studio is an e-commerce website for scented candles.

The website allows customers to:
- Browse products.
- Filter products by category.
- View individual product details.
- Add products to a shopping cart.
- Register and log in.
- Place orders.
- View and update their customer profile.
- View their order history.

The project is built as part of a group assignment. Follow the requirements in `docs/PRD.md` and the database structure in `docs/ER.md`.

## 2. Technology Stack

Use the following technologies:

- Next.js 16.4.6
- TypeScript
- React
- Next.js App Router
- Supabase for authentication and PostgreSQL database hosting
- postgres.js for database queries
- CSS Modules or the styling approach already established in the project

Do not introduce additional frameworks or libraries without asking first.

## 3. General Coding Rules

- Use TypeScript throughout the project.
- Prefer Server Components by default.
- Use Client Components only when browser-side interactivity is needed.
- Keep components small and reusable.
- Use clear and descriptive names.
- Avoid unnecessary code duplication.
- Keep database logic separate from UI components.
- Handle errors properly and provide useful feedback to users.
- Keep the code readable and easy for other group members to understand.
- Do not make unrelated changes when working on a specific task.
- Do not overwrite another group member's work.

## 4. Project Structure

Follow the existing project structure.

Use these conventions where applicable:

- `app/` – Pages, layouts and route handlers.
- `components/` – Reusable UI components.
- `lib/` – Database connections, adapters and shared business logic.
- `public/` – Static assets and product images.
- `docs/` – Project documentation, tickets and design material.
- `db/setup.sql` – Database setup and SQL definitions.

Each group member is responsible for their own adapter file under `lib/`.

Do not move or rename files without a good reason.

## 5. Database Rules

- Use PostgreSQL through Supabase.
- Use `postgres.js` for database queries.
- Read the database connection string from the `DATABASE_URL` environment variable.
- Never expose database credentials in client-side code.
- Follow the database structure defined in `docs/ER.md`.
- Do not create additional database tables without discussing the change with the group.
- Use parameterized SQL queries.
- Keep database operations inside the appropriate adapter or server-side module.

The application database contains these tables:

- categories
- products
- profiles
- orders
- order_items
- stock_reservations

Supabase Auth manages authentication users through its built-in auth.users table.

The stock_reservations table is used to reserve product quantities
for pending orders during the Stripe payment process.

## 6. Authentication and Security

- Use Supabase Auth for registration, login and logout.
- Users must be authenticated before placing an order.
- Users must only be able to access their own profile and orders.
- Always verify the authenticated user's identity on the server before performing protected operations.
- Never trust a user ID supplied by the browser without verifying it.
- Never trust prices, totals or stock values supplied by the client.
- Fetch current product prices and stock from the database when creating an order.
- Validate all user input on the server.
- Never commit `.env` files, passwords, API keys or database credentials to Git.

Important: Database queries made through a privileged database connection must include server-side ownership checks. Do not assume that Supabase Row Level Security automatically protects queries made through a privileged `postgres.js` connection.

## Stripe Security

- Stripe secret keys must only be used server-side.
- Never expose Stripe secret keys to browser code.
- Always verify Stripe webhook signatures.
- Use Stripe test mode during development.
- Never trust payment status from query parameters or return URLs.
- Retrieve order totals from the database.
- Verify order ownership before showing order details.
- Never trust an order ID supplied by the browser without checking
  that the authenticated user owns the order.

## 7. Shopping Cart and Orders

- Store the shopping cart in `localStorage`.
- The cart must survive page reloads.
- Customers must be able to add, remove and update product quantities.
- Validate product availability and current prices on the server when an order is placed.
- Do not allow orders with zero or negative quantities.
- Save product names and unit prices as snapshots in `order_items`.
- Save the delivery address and postal code in the order.
- New orders must have the status `pending`.
- Clear the shopping cart only after the order has been successfully created.
- Handle order creation and stock updates safely using database transactions where appropriate.

Stripe Hosted Checkout is used for payment processing.

Orders must be created with status `pending` before a Stripe Checkout
Session is created.

Stock must be reserved for 30 minutes before payment.

Stripe webhooks are the authoritative source for payment status.

The success URL must never mark an order as paid.

Successful payment must update order status and product stock
atomically.

Expired Checkout Sessions must cancel pending orders and release
their active stock reservations.

Repeated webhook events must not duplicate stock deductions.

## 8. Design Guidelines

Follow the SOLÉ Studio visual identity.

Brand:
- Name: SOLÉ Studio
- Slogan: "A little warmth, every day."

Color palette:
- Warm Cream: `#F7F3EB`
- Sand: `#E7D8C5`
- Terracotta: `#B87955`
- Dark Brown: `#49382F`
- White: `#FFFFFF`

Typography:
- Playfair Display for headings.
- Inter for body text.

Design principles:
- Minimalist Scandinavian design.
- Warm, elegant and calm appearance.
- Consistent spacing and reusable components.
- Responsive layouts for desktop and mobile.
- Accessible color contrast and readable typography.

Use the Figma design in `docs/design/` as the visual reference.

## 9. Testing and Quality

Before considering a task complete:

- Test the functionality manually in the browser.
- Add or update integration tests when relevant.
- Check loading, success and error states.
- Check that the feature works on mobile and desktop.
- Run `npm run build`.
- Fix TypeScript errors and build errors before finishing.

Do not claim that something has been tested unless it has actually been tested.

## 10. Working with Tickets

- Follow the task descriptions in `docs/tickets/`.
- Work only on the requested ticket unless asked otherwise.
- Respect the responsibilities assigned to each group member.
- Do not silently change shared database structures or interfaces.
- If a ticket conflicts with the PRD or ER diagram, explain the conflict before making changes.
- Keep documentation updated when functionality or architecture changes.

## 11. Git and Collaboration

- Use clear and descriptive commit messages.
- Do not commit unfinished or unrelated changes.
- Do not overwrite another person's work.
- Keep changes focused and easy to review.
- Do not commit secrets or environment files.

## 12. Important Instructions for the AI Agent

Before making changes:

1. Read this file.
2. Read the relevant ticket.
3. Check the existing project structure and code.
4. Check `docs/PRD.md` and `docs/ER.md` when relevant.
5. Explain the planned changes if the task is large or affects shared functionality.

When finishing a task:

1. Summarize what was changed.
2. List the files that were created or modified.
3. Explain how the changes can be tested.
4. Mention any tests or build commands that were actually run.
5. Mention anything that still needs attention.

If requirements are unclear, ask before making major assumptions.

## Stage 2 – Orders / Stripe

Rasmus is responsible for the Orders and Stripe integration.

Relevant tickets:
- ORDERS-05
- ORDERS-06
- ORDERS-07
- ORDERS-08
- ORDERS-09
- ORDERS-10

Work only on the requested ticket.

Do not implement Products/Algolia or Customers/Resend features
inside the Orders adapter.

Coordinate shared interfaces with the other group members.

The Stripe webhook must trigger the agreed integration flow
after a successful payment.

Do not change shared database structures without documenting
the change in docs/ER.md and coordinating with the group.

## Stage 2 – Products / Algolia

Chariklia is responsible for the Products and Algolia integration.

Relevant tickets:
- PRODUCTS-06
- PRODUCTS-07
- PRODUCTS-08
- PRODUCTS-09
- PRODUCTS-10
- PRODUCTS-11

Work only on the requested ticket.

Keep Algolia search and write keys server-side.

The Stripe webhook flow must update Algolia stock after a successful payment.
Coordinate the shared integration interface with the Orders group member.

Do not implement Stripe payment or webhook behavior inside the Algolia adapter.

**The goal is to build a working, secure and maintainable e-commerce application while keeping the code understandable for all three group members.**

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
