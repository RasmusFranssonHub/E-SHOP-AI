# Prompt log – Chariklia (Products)

One main prompt per ticket. Long prompts are shortened, follow-ups are summarized. ⚠️ = the agent did something wrong or unexpected.

## SHARED-01 – Supabase project

No prompt. Created the Supabase project by hand and put the keys in `.env.local`. Checked with `git status` that it is not tracked.

## SHARED-02 – Database

**Prompt (shortened):** Read AGENTS.md, PRD.md and ER.md. Create db/setup.sql that matches ER.md: five tables with keys and CHECK constraints. Add customer_name, email and city to orders. Add a trigger that creates a profile on sign-up, RLS on all tables and seed data. Make it safe to run again.

**Result:** Five tables, RLS, a profile trigger and seed data. Tested in Supabase.

**Follow-ups:**

- ⚠️ The agent removed the ER diagram image link without being asked. I asked it to put it back.
- ⚠️ In my review I found that `profiles.id` lacked `ON DELETE CASCADE`, so deleting a test user would fail. Fixed.

## SHARED-03 – Shared database connection

**Prompt (shortened):** Install postgres and server-only. Create lib/db.ts with one shared connection that reads DATABASE_URL and throws a clear error if it is missing. Use prepare: false for the Supabase pooler. Show the products on the homepage as a check.

**Result:** Works. `DATABASE_URL` stays on the server because of `server-only` and no `NEXT_PUBLIC_` prefix.

## PRODUCTS-01 – Seed data

**Prompt (shortened):** Replace the seed data with the 4 candles from our Figma design: Vanilla Glow, Soft Morning, Calm Evening and Amber Woods, with category, price, image and stock 20.

**Result:** 4 candles with images exported from Figma. I removed the old products in Supabase.

## PRODUCTS-02 – Product catalog

**Prompt (shortened):** Make getProducts() in lib/products.ts and formatPrice() in lib/format.ts ("149 kr"). Build /products as a grid like the Figma image, with a ProductCard component. Clicking a card goes to /products/[id].

**Result:** `/products` shows the candles with images, names, descriptions and prices.

**Follow-ups:**

- ⚠️ The agent tried to start a second dev server while mine was running. I skipped it.
- After merging main, I asked the agent to match the group's style and add the shared header.
- ⚠️ The header text was white on white. I noticed it and asked for a dark color.

## PRODUCTS-03 – Category filter

**Prompt (shortened):** Add getCategories() and a category filter on /products. Keep the category in the URL (/products?category=Woody). Show which button is selected. Keep it a Server Component.

**Result:** The filter works and the category is kept in the URL.

**Follow-ups:**

- ⚠️ My own prompt said "All", but PRD.md says "All Products". Fixed.
- Added Vitest integration tests against the real database. 3 tests pass.

## PRODUCTS-04 – Product page and cart

**Prompt (shortened):** Add getProductById(). Build /products/[id] with image, name, description, price, category and stock. Add a quantity selector and an "Add to cart" button that uses Rasmus' addToCart(). Show "Out of stock" if stock is 0.

**Result:** The product page works, and the candle ends up in the cart.

**Follow-ups:**

- ⚠️ The agent changed my test file without being asked. I ran the tests myself to check them.
- ⚠️ The image got grey areas, then became much too big. Fixed with a maximum width. Lesson: a layout prompt must say the size, not only the shape.
- Added 2 tests. 5 tests pass.

## PRODUCTS-05 – Homepage

**Prompt:** Build PRODUCTS-05: the homepage in app/page.tsx, following docs/PRD.md 5.1 and the attached Figma design. Reuse AuthHeader, ProductCard and getProducts(). Use public/images/hero.png with a SHOP NOW link to /products. Add a shared Footer component.

**Result:** A homepage with the header, a welcome section, the products and a footer.

**Follow-ups:**

- ⚠️ The Figma image was not attached, so the agent used a group member's image. I attached the right one.
- ⚠️ The build failed because of iCloud copies in `.next`. Fixed with `rm -rf .next`.
- Added a test. 6 tests pass.

## PRODUCTS-06 – Algolia adapter

**Prompt:** Create lib/integrations/search.ts that connects to Algolia. It should be able to search products (2 per page), send all products to Algolia, and update stock for one product. Keep the keys secret on the server and show a clear error if Algolia does not answer. Add a test.

**Result:** Adapter and test with mocked Algolia. 5 tests pass.

**Follow-up:** ⚠️ The agent invented its own env names and used an admin key. I asked it to use our names and the write key.

## PRODUCTS-07 – Sync script

**Prompt:** Create a script that sends all active products from the database to Algolia, using lib/integrations/search.ts. Run it with npm run algolia:sync. It must work from the terminal. Add a test.

**Result:** The products were sent to Algolia. I checked them in the Algolia dashboard.

**Follow-up:** ⚠️ The script did not exit after syncing. I asked the agent to close the database connection.

## PRODUCTS-08 – Search page

**Prompt:** Create a search page at /search. It has a search box, and the results come from searchProducts. Show "No products found" if nothing matches, and a clear English error if Algolia does not answer. Use the same style as the products page. Add a test.

**Result:** The search page works.

**Follow-ups:**

- ⚠️ The agent also added pagination (PRODUCTS-09) without being asked. I kept it.
- ⚠️ Search showed no products, even with an empty search. The agent had added a filter Algolia did not support. Fixed.

## PRODUCTS-09 – Pagination

**Prompt:** On /search, show "Page X of Y" with Previous / Next. Validate page with Zod and show "Invalid page" if it is wrong. A new search starts on page 1. Add a test.

**Result:** Pagination works. `?page=99` shows "Invalid page".

**Follow-up:** Made "Invalid page" plain text, like "No products found".

## PRODUCTS-10 – Stock to Algolia after payment

No prompt. Rasmus connected my updateProductStockInAlgolia() in lib/paid-order-integrations.ts. I tested it: stock in Algolia matched Supabase after a test payment.

## PRODUCTS-11 – Algolia setup docs

**Prompt:** Add an Algolia section to README.md and the Algolia variable names to .env.example (no real keys). Explain how to set up Algolia and run npm run algolia:sync.

**Result:** README section and .env.example created. I checked that no real keys were included.

## More products (group decision)

**Prompt:** Add 8 new products to the seed data in db/setup.sql, stock 20 each, with name, category and price. Write a short English description for each. Also give me the SQL to insert them in the Supabase SQL Editor.

**Result:** 12 products in total. I made the images in ChatGPT in the same style as the Figma images, ran the SQL in Supabase and synced to Algolia.

**Follow-ups:**

- Changed search to 3 products per page, so 12 products give 4 pages.
- ⚠️ The old tests expected 4 products and an exact stock of 20, but stock changes when orders are placed. Updated the tests. 19 tests pass.

## Search link in header

**Prompt:** Add a SEARCH link to /search in components/AuthHeader.tsx, next to SHOP. Same style as the other links.

**Result:** The search page can be reached from the header. Mohammed approved the change to his file.

## Extra – Layout and checkout page

**Prompts (summary):** Aligned search and homepage layout, moved search to an icon in the header, added quick "Add to cart" on product cards, and styled the checkout confirmation page.
**Follow-up:** ⚠️ The search page became too narrow, and the agent missed the header. Fixed with follow-ups.
