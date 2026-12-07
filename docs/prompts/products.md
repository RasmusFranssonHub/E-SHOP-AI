# Prompt log – Chariklia (Products)

One main prompt per ticket. Follow-up prompts and results are summarized. ⚠️ = the agent did something wrong or unexpected.

## SHARED-01 – Supabase project (2026-11-30)

No prompt. Created the Supabase project by hand and put the keys in `.env.local`. Checked with `git status` that it is not tracked.

## SHARED-02 – Database (2026-11-30)

```
Read AGENTS.md, docs/PRD.md, docs/ER.md and README.md (the Swedish fixed requirements).

Create db/setup.sql for Supabase Postgres that matches docs/ER.md.
- Tables: categories, products, profiles, orders, order_items, with the primary keys, foreign keys and CHECK constraints from ER.md.
- The fixed requirements say checkout collects name, email, postal code and city. Add customer_name, email and city to orders, and update docs/ER.md so it matches.
- Add a trigger on auth.users that creates a profile row automatically on sign-up. Use full_name from the user metadata, with an empty string as fallback.
- Enable Row Level Security on all tables, with the policies described in ER.md section 6.
- Make the script safe to run again.
- Add seed data: the categories Floral, Woody and Sweet, and about 8 scented candles with placeholder image URLs.

Do not change any other files. When you are done, explain each table and relation in simple terms.
```

**Result:** `db/setup.sql` with five tables, RLS, a profile trigger and seed data. Tested in Supabase: the tables, seed data and trigger work.

**Follow-ups:**

- ⚠️ The agent removed the ER diagram image link without being asked. I asked it to put the link back.
- ⚠️ In my review I found that `profiles.id` lacked `ON DELETE CASCADE`, so deleting a test user would fail. I asked the agent to add it.

## SHARED-03 – Shared database connection (2026-11-30)

```
Read AGENTS.md. This is SHARED-03, part 1: the shared database connection.

- Install the packages postgres and server-only.
- Create lib/db.ts with one shared postgres.js connection. Import "server-only" so it can never be used in browser code. Read DATABASE_URL from process.env and throw a clear error if it is missing. Use prepare: false, because we use the Supabase Transaction pooler.
- Update app/page.tsx to be a Server Component that reads all products (name and price) from the products table using lib/db.ts and shows them in a simple list, as a temporary check that the connection works.

Do not change any other files. When you are done, explain which code runs on the server and which runs in the browser, and why DATABASE_URL never reaches the browser.
```

**Result:** Works, the products are shown on localhost:3000. `DATABASE_URL` stays on the server, because `server-only` blocks browser imports and the variable has no `NEXT_PUBLIC_` prefix.

## PRODUCTS-01 – Database and seed data (2026-12-01)

The database was created in SHARED-02. This ticket updated the seed data to match the Figma design.

```
Update the seed data in db/setup.sql to match our Figma design. Replace the 8 products with these 4, and reuse the first 4 product ids (20000000-0000-4000-8000-000000000001 to ...000000000004):

- Vanilla Glow, category Sweet, price 149.00, image_url /images/products/vanilla-glow.png
- Soft Morning, category Floral, price 159.00, image_url /images/products/soft-morning.png
- Calm Evening, category Floral, price 149.00, image_url /images/products/calm-evening.png
- Amber Woods, category Woody, price 169.00, image_url /images/products/amber-woods.png

Write a short one-sentence description for each product and give each a stock of 20. The prices are in Swedish kronor. Do not change anything else in the file.
```

**Result:** 4 candles with images exported from Figma. I removed the old products in Supabase.

## PRODUCTS-02 – Product catalog (2026-12-01)

Sent with an export of the Figma design.

```
This is ticket PRODUCTS-02: Product catalog. Follow AGENTS.md.
The attached image shows how the page should look.

1. Make a function that gets all products from the database. Put it in lib/products.ts and use lib/db.ts.
2. Make a function that shows prices as Swedish kronor, like "149 kr". Put it in lib/format.ts.
3. Make a page at /products that shows all products in a grid, like the image: 4 per row on a computer, 2 per row on a phone.
4. Each product card shows the image, the name in capital letters, a short description and the price. Put the card in components/ProductCard.tsx.
5. The images are in public/images/products/.
6. Clicking a card goes to /products/[id]. It is OK if that page does not exist yet.
7. If there are no products, show a short message.

Do not make a header or menu. Do not change the database or lib/db.ts.
When you are done, run npm run build and explain in simple words which files run on the server and which run in the browser.
```

**Result:** `/products` shows the 4 candles with images, names, descriptions and prices like "149 kr".

**Follow-ups:**

- ⚠️ The agent tried to start a second dev server while mine was running. I skipped it.
- After merging main (2026-12-03), my pages had a cream background and Arial, while the others used white, Inter and Cormorant Garamond. I asked the agent to match their style and to add the shared header.
- ⚠️ The header text was invisible (white on white). I noticed it because the mouse showed a link where I could not see any text, and asked the agent to give it a dark color.

## PRODUCTS-03 – Category filter (2026-12-01)

```
This is ticket PRODUCTS-03: Category filtering. Follow AGENTS.md and docs/PRD.md section 5.2.

1. Add a function getCategories() in lib/products.ts that gets all categories from the database.
2. Change getProducts() so it can get only the products in one category.
3. On the /products page, show a row of category buttons above the products: "All" first, then one button per category.
4. Use the address to remember the category, like /products?category=Woody. Clicking a button changes the address.
5. Clicking "All" shows all products again.
6. Show which button is selected, for example with a line under it.
7. Keep the page a Server Component. The filter should work without client-side JavaScript.

Keep the same style as the product cards. Do not change the database or lib/db.ts.
When you are done, run npm run build and explain in simple words how the filter works.
```

**Result:** The filter works, and the category is kept in the address (`/products?category=Floral`).

**Follow-ups:**

- ⚠️ My own prompt was wrong: PRD.md says "All Products", not "All". I asked the agent to rename the button.
- Centered the cards when a category has fewer than 4 products.

**Tests (Vitest, chosen by the group):** I asked the agent to add integration tests for PRODUCTS-01–03 against the real database. 3 tests pass. The agent found a problem I had missed: Next.js does not load `.env.local` in test mode, so it loaded it in the test setup.

## PRODUCTS-04 – Product page and add to cart (2026-12-03)

Uses Rasmus' `addToCart()` from `app/cart/cart-store.ts`, so I did not build my own cart. Sent with an export of the Figma design.

```
This is ticket PRODUCTS-04: Product details and cart integration. Follow AGENTS.md and docs/PRD.md section 5.3. The attached image shows how the page should look.

1. Add a function getProductById(id) in lib/products.ts that gets one active product with its category name.
2. Make the page app/products/[id]/page.tsx. Show the shared header from components/AuthHeader.tsx at the top, like on the /products page.
3. Show a large image, the name, the description, the price (use formatPrice), the category and how many are in stock.
4. If the product does not exist, show the 404 page.
5. Add a quantity selector (− 1 +). It cannot go below 1 or above the stock.
6. Add an "Add to cart" button that uses addToCart() from app/cart/cart-store.ts. Send the price as the string from the database, like "149.00", because cart-store checks that format. Show a short message when the candle has been added.
7. If the stock is 0, show "Out of stock" and disable the button.
8. Use the same style as the /products page.

Put the quantity selector and button in components/AddToCartForm.tsx. Only that file needs to be a Client Component.
Do not change app/cart/cart-store.ts, AuthHeader.tsx or other group members' files.
When you are done, run npm run build and explain in simple words which parts run on the server and which run in the browser.
```

**Result:** The product page works, and the candle ends up in the cart (checked on `/cart`).

**Follow-ups:**

- ⚠️ The agent changed my test file without being asked, so the build could pass. I ran `npm test` myself to check that the tests still worked.
- The page did not look like the design. I asked the agent to show the whole image and put the quantity selector and button on one row.
- ⚠️ This gave grey areas next to the image, and when I asked for a portrait box the image became much too big. Fixed by giving a maximum width. Lesson: a layout prompt must say the size, not only the shape.
- Added 2 integration tests for `getProductById()`. 5 tests pass.

## PRODUCTS-05 – Homepage (2026-12-03)

Not in anyone's tickets, but required by PRD.md 5.1. I took it after asking the group. Before starting I removed file copies ending in " 2" that iCloud had made (`git clean -fd`), so they were never committed.

Kept short, as my teacher recommended:

```
Build PRODUCTS-05: the homepage in app/page.tsx, following docs/PRD.md 5.1 and the attached Figma design.
Reuse AuthHeader, ProductCard and getProducts(). Use public/images/hero.png for the welcome section, with a SHOP NOW link to /products. Add a shared Footer component.
Keep the existing cart link, the "My profile" link and the logout button. Only change app/page.tsx and add new files.
```

**Result:** A homepage with the header, a welcome section, the products and a footer.

**Follow-ups:**

- ⚠️ The Figma image was not attached, so the agent looked at a group member's image instead. I attached the right one.
- ⚠️ The build failed because of iCloud copies in `.next`. Fixed with `rm -rf .next`.
- The welcome section did not match the design (zoomed image and a big slogan). I asked the agent to follow the design.
- Added an integration test. 6 tests pass.

## PRODUCTS-06 – Algolia adapter

**Prompt:** Create lib/integrations/search.ts that connects to Algolia: search (2 per page), send all products, update stock. Secret keys, clear errors, add a test.
**Result:** Adapter and test created. 5 tests pass.
**Follow-up:** ⚠️ Agent used wrong env names, fixed.

## PRODUCTS-07 – Algolia sync script

**Prompt:** Create a script that sends all active products from the database to Algolia, using lib/integrations/search.ts. Run it with npm run algolia:sync. Add a test.
**Result:** Script and test created. 4 products sent to Algolia.

## PRODUCTS-08 – Search page

**Prompt:** Create a search page at /search with a search box, using searchProducts. Show "No products found" and a clear error if Algolia fails. Same style as products page. Add a test.
**Result:** Page and tests created. ⚠️ The agent also added pagination (PRODUCTS-09) without being asked. I kept it.
**Follow-up:** ⚠️ Search showed no products. The agent had added a filter Algolia did not support. Fixed.

## PRODUCTS-09 – Pagination

**Prompt:** On /search, show "Page X of Y" with Previous / Next. Validate page with Zod and show "Invalid page". A new search starts on page 1. Add a test.
**Result:** Pagination and tests done. 13 tests pass.
**Follow-up:** Made "Invalid page" plain text like "No products found".

## PRODUCTS-11 – Algolia setup docs

**Prompt:** Add an Algolia section to README.md and the variable names to .env.example (no real keys). Explain setup and npm run algolia:sync.
**Result:** README section and .env.example created.
