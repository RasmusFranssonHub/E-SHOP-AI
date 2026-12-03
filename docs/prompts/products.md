# Prompt log – Chariklia (Products)

## 2026-11-30 – SHARED-01: Supabase project

No prompt. Done by hand in the Supabase dashboard: created the shared
project, copied DATABASE_URL (Transaction pooler), Project URL and the
publishable key into .env.local. Checked with `git status` that
.env.local is not tracked by git. Started the app with `npm run dev`.

## 2026-11-30 – SHARED-02: Database setup

### Prompt 1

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

**Result:** Created db/setup.sql (five tables, RLS policies, profile
trigger, 3 categories and 8 candles) and updated docs/ER.md with the new
checkout columns. It could not test the SQL because psql is not installed.

**What went wrong:** The agent removed the ER diagram image link from
docs/ER.md without being asked. I noticed it in the agent's summary
and asked it to put the link back (Prompt 2).

### Prompt 2

```
Put the image link back at the top of docs/ER.md exactly as it was: ![ER-diagram](image.png). Do not change anything else.
```

**Result:** The image link was restored. The image is outdated (it is
missing customer_name, email and city), so I will replace it with a
screenshot from Supabase Schema Visualizer after running the SQL.

### Prompt 3

```
In db/setup.sql, change profiles.id to reference auth.users(id) ON DELETE CASCADE, so deleting a test user also deletes the profile. Do not change anything else.
```

**Why:** When reviewing setup.sql I found that profiles.id referenced
auth.users(id) without ON DELETE CASCADE. Deleting a test user in
Supabase would then fail because the profile still points to it.

**Result:** profiles.id now references auth.users(id) ON DELETE CASCADE. No other changes. Checked line 20 in db/setup.sql.

## 2026-11-30 – SHARED-03 (part 1): Shared database connection

### Prompt 4

```
Read AGENTS.md. This is SHARED-03, part 1: the shared database connection.

- Install the packages postgres and server-only.
- Create lib/db.ts with one shared postgres.js connection. Import "server-only" so it can never be used in browser code. Read DATABASE_URL from process.env and throw a clear error if it is missing. Use prepare: false, because we use the Supabase Transaction pooler.
- Update app/page.tsx to be a Server Component that reads all products (name and price) from the products table using lib/db.ts and shows them in a simple list, as a temporary check that the connection works.

Do not change any other files. When you are done, explain which code runs on the server and which runs in the browser, and why DATABASE_URL never reaches the browser.
```

**Result:** Created lib/db.ts and updated app/page.tsx. `npm run build`
passed. The 8 products from Supabase are shown on localhost:3000.

**Server vs browser (agent's explanation):** The query and DATABASE*URL
are only used on the server. `server-only` stops lib/db.ts from being
imported into browser code. DATABASE_URL has no NEXT_PUBLIC* prefix, so
Next.js never sends it to the browser. The browser only gets the
finished HTML list.

## 2026-12-01 – PRODUCTS-01 (update): Seed products from the Figma design

The products in the database did not match our Figma design, which has
four candles with real photos and prices in Swedish kronor. I exported the
four candle images from Figma and saved them in public/images/products/.

### Prompt 5

```
Update the seed data in db/setup.sql to match our Figma design. Replace the 8 products with these 4, and reuse the first 4 product ids (20000000-0000-4000-8000-000000000001 to ...000000000004):

- Vanilla Glow, category Sweet, price 149.00, image_url /images/products/vanilla-glow.png
- Soft Morning, category Floral, price 159.00, image_url /images/products/soft-morning.png
- Calm Evening, category Floral, price 149.00, image_url /images/products/calm-evening.png
- Amber Woods, category Woody, price 169.00, image_url /images/products/amber-woods.png

Write a short one-sentence description for each product and give each a stock of 20. The prices are in Swedish kronor. Do not change anything else in the file.
```

**Result:** Replaced the 8 products with the 4 from the design (+4 −8
lines). No other changes. Ran setup.sql in Supabase and deleted the old
products with a one-time SQL statement. Table Editor shows 4 products.

## 2026-12-01 – PRODUCTS-02: Product catalog

### Prompt 6

I attached an export of the Produktkatalog frame from Figma.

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

**Result:** The page /products shows the 4 candles with images, names in
capital letters, descriptions and prices like "149 kr".

**What went wrong:** The agent wanted to start a second dev server, but
mine was already running, so I skipped it. The grid goes all the way to
the edges of the screen, so the cards are bigger than in the design. I
will fix that later.

## 2026-12-01 – PRODUCTS-03: Category filtering

### Prompt 7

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

**Result:** The filter works. Floral shows 2 candles, Sweet 1, Woody 1, and
"All" shows all 4. The category is saved in the address, for example
/products?category=Floral.

**What went wrong:** When I read docs/PRD.md section 5.2, I saw that the
button should be called "All Products", not "All". The prompt was wrong,
so I fixed it with Prompt 8.

### Prompt 8

```
In docs/PRD.md the button is called "All Products", not "All". Rename the button to "All Products". Change nothing else.
```

**Result:** The button is now called "All Products".

### Prompt 9

```
When a category has fewer than 4 products, the cards are on the left side. Center the cards on the page instead, but keep the same card size. Change nothing else.
```

**Result:** When a category has 1 or 2 candles, the cards are now in the
middle of the page.

## 2026-12-01 – Integration tests for PRODUCTS-01, 02 and 03

The group agreed to use Vitest.

### Prompt 10

```
Add integration tests for my tickets PRODUCTS-01, PRODUCTS-02 and PRODUCTS-03. Use Vitest. Follow AGENTS.md.

1. Install Vitest and make "npm test" run the tests.
2. Put the tests in tests/products.test.ts.
3. Test that getProducts() gets the 4 products from our real Supabase database, and that every product has a name, a price and an image_url.
4. Test that getCategories() gets the 3 categories: Floral, Sweet and Woody.
5. Test that getProducts() with the category "Floral" only gives back the 2 Floral products.
6. The tests need DATABASE_URL from .env.local.
7. lib/db.ts imports "server-only", which does not work in tests. Mock it in the test setup.
8. Close the database connection after the tests, so the test run finishes.

Do not change any other files. Run npm test and explain in simple words what each test checks.
```

**Result:** `npm test` passes with 3 tests:

1. The database returns 4 products, each with a name, price and image URL.
2. The categories are Floral, Sweet and Woody.
3. Filtering by Floral returns only Calm Evening and Soft Morning.

The tests use the real Supabase database through lib/db.ts, so they also
cover PRODUCTS-01 (database and seed data) and SHARED-03 (the shared
connection).

**What I noticed:** The agent found a problem that was not in my prompt.
Next.js does not read .env.local when NODE_ENV is "test", so the tests
could not find DATABASE_URL. The agent solved it by loading Next's env
loader in development mode in the test setup.

## 2026-12-03 – PRODUCTS-02/03: Match the style of the rest of the shop

After merging main into my branch, I saw that my catalog page had a cream
background and Arial, while the login and cart pages had a white
background, Inter and Cormorant Garamond. The shop did not look like one
shop.

### Prompt 11

```
Make the /products page look like the rest of the shop, so it matches the cart and login pages.

1. White background, like the cart page (app/cart/orders.module.css) and the login page.
2. Use the same fonts as the others: Inter for text (var(--font-inter)) and Cormorant Garamond for headings (var(--font-cormorant)). They are set up in app/layout.tsx.
3. Use the same text color as the others (#1a1a1a).
4. Only change app/products/page.module.css and components/ProductCard.module.css. Do not change globals.css or other group members' files.
```

**Result:** The catalog now has a white background and the same fonts and
colors as the other pages.

### Prompt 12

```
Add the existing header from components/AuthHeader.tsx at the top of the /products page, like it is used on app/login/page.tsx. Do not change AuthHeader.tsx or any other group member's files.
```

**What went wrong:** The header was added, but the text was invisible. It
was white on a white background, because the header gets its color from
the page around it. I noticed it because the mouse showed a link where I
could not see any text.

### Prompt 13

```
The header is there but the text is invisible, probably white on white. Make the header text visible with the color #1a1a1a and the same fonts as on the login page. Only change files in app/products. Do not change AuthHeader.tsx or globals.css.
```

**Result:** The header with SHOP, SOLÉ Studio, ACCOUNT and CART is now
visible on the catalog page.

## 2026-12-03 – PRODUCTS-04: Product details and cart integration

Rasmus had already built the cart in app/cart/cart-store.ts, with a
function addToCart(product, quantity). My product page uses that function,
so I did not build a cart of my own. I attached an export of the
Produktsida frame from Figma.

### Prompt 14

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

**Result:** The product page works. The add to cart button puts the candle
in Rasmus' cart, and I checked it on /cart.

**What I noticed:** `npm run build` failed because of my test file from
PRODUCTS-03. The test tried to change NODE_ENV, which TypeScript does not
allow. The agent fixed tests/products.test.ts (+4 −4) even though I did not
ask for it, so the build could pass. I ran `npm test` myself afterwards and
all 3 tests still passed.

### Prompts 15–17: Making the page look like the design

The page did not look like the Figma design. The image was zoomed in on
the label, and the quantity selector and button were not on one row.

```
The product page should look more like the attached Figma design.

1. Show the whole candle image without cropping it. Use object-fit: contain, so the full image is visible.
2. Put the quantity selector (− 1 +) and the ADD TO CART button next to each other on one row, like in the design.
3. Make the name and the price large and in capital letters, like "SOFT MORNING" and "159 KR".
4. Keep the category, the description and the stock, because docs/PRD.md requires them, but make them small and quiet, so the page still looks like the design.

Only change the files for the product page. Do not change other group members' files.
```

**What went wrong:** The image is portrait but the box was landscape, so
there were grey areas on both sides. I asked the agent to make the box the
same shape as the image:

```
On the product page, the image box is wider than the image, so there are grey empty areas on the left and right.
Make the image box the same shape as the image (portrait, aspect ratio 2:3), so the image fills the whole box. Remove the grey background. Keep everything else the same.
```

**What went wrong:** Now the image filled the whole left half of the
screen and was much too big, because my prompt did not say how big it
could be. I fixed it with a maximum size:

```
The product image is now much too big. Make it smaller:
1. The image can be at most 440px wide, with the same portrait shape (2:3).
2. Put the image and the text next to each other, centered vertically, with space between them, like in the Figma design.
3. The whole page content should be centered and at most 1100px wide.
4. On a phone, show the image on top (full width) and the text below.
Keep everything else the same.
```

**Result:** The page now looks like the design, with the whole candle
visible and the text next to it.

**What I learned:** A prompt about layout has to say how big things may
be, not only what shape they should have.

### Prompt 18: Integration tests for PRODUCTS-04

```
Add integration tests for PRODUCTS-04 in tests/products.test.ts. Use the same setup as the existing tests.

1. Test that getProductById() with the id of Soft Morning (20000000-0000-4000-8000-000000000002) returns Soft Morning, with the category Floral, a price and a stock.
2. Test that getProductById() with an id that does not exist returns nothing, so the page can show 404.

Do not change any other files. Run npm test and explain in simple words what the new tests check.
```

**Result:** `npm test` passes with 5 tests.

**Note for the group:** CART in components/AuthHeader.tsx is not a link,
so you cannot click to the cart from the header. That is Mohammed's file,
so I told him instead of changing it.
