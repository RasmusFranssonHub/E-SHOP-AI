Chariklia ansvarar

Person 1 – Products
11 tickets

- PRODUCTS-01: Database and seed data
- PRODUCTS-02: Product catalog
- PRODUCTS-03: Category filtering
- PRODUCTS-04: Product details and cart integration
- PRODUCTS-05: Homepage (welcome section, selected products, footer)

## Stage 2 – Algolia

- PRODUCTS-06: Algolia adapter in lib/integrations/search.ts
  Done when: search, sync and stock update work, with a test.

- PRODUCTS-07: Sync script (npm run algolia:sync)
  Done when: the active products are in Algolia, with a test.

- PRODUCTS-08: Search page /search
  Done when: customers can search, with a test.

- PRODUCTS-09: Pagination (3 per page, Previous / Next, "Page X of Y")
  Done when: 12 products give 4 pages, with a test.

- PRODUCTS-10: Send new stock to Algolia from the Stripe webhook
  Done when: Algolia is updated after a test payment, with a test.

- PRODUCTS-11: Algolia setup in README.md and .env.example
  Done when: a group member can set up Algolia from the README.
