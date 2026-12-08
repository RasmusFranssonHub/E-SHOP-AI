import "server-only";

import { sql } from "../db.ts";

const PRODUCTS_PER_PAGE = 3;

export type SearchProduct = {
  id: string;
  name: string;
  description: string;
  price: string;
  image_url: string;
  stock: number;
  category_name: string;
  is_active: boolean;
};

type AlgoliaSearchResponse<T> = {
  hits: T[];
  page: number;
  nbPages: number;
  nbHits: number;
};

function getAlgoliaConfig() {
  const appId = process.env.ALGOLIA_APP_ID;
  const indexName = process.env.ALGOLIA_INDEX_NAME;
  const searchApiKey = process.env.ALGOLIA_SEARCH_KEY;
  const writeApiKey = process.env.ALGOLIA_WRITE_KEY;

  if (!appId || !indexName || !searchApiKey || !writeApiKey) {
    throw new Error(
      "Algolia is not configured. Set ALGOLIA_APP_ID, ALGOLIA_SEARCH_KEY, ALGOLIA_WRITE_KEY, and ALGOLIA_INDEX_NAME on the server.",
    );
  }

  return { appId, indexName, searchApiKey, writeApiKey };
}

async function algoliaRequest<T>(
  url: string,
  apiKey: string,
  body: unknown,
  operation: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-algolia-application-id": process.env.ALGOLIA_APP_ID!,
        "x-algolia-api-key": apiKey,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(`Algolia did not respond while trying to ${operation}.`);
  }

  if (!response.ok) {
    throw new Error(
      `Algolia did not respond successfully while trying to ${operation} (HTTP ${response.status}).`,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(`Algolia returned an invalid response while trying to ${operation}.`);
  }
}

export async function searchProducts(
  query: string,
  page = 0,
): Promise<AlgoliaSearchResponse<SearchProduct>> {
  if (!Number.isSafeInteger(page) || page < 0) {
    throw new Error("Search page must be a non-negative integer.");
  }

  const { appId, indexName, searchApiKey } = getAlgoliaConfig();
  return algoliaRequest<AlgoliaSearchResponse<SearchProduct>>(
    `https://${appId}-dsn.algolia.net/1/indexes/${encodeURIComponent(indexName)}/query`,
    searchApiKey,
    {
      query,
      page,
      hitsPerPage: PRODUCTS_PER_PAGE,
    },
    "search products",
  );
}

async function sendProductsToIndex(
  products: SearchProduct[],
  operation: string,
): Promise<void> {
  if (products.length === 0) return;

  const { appId, indexName, writeApiKey } = getAlgoliaConfig();
  await algoliaRequest(
    `https://${appId}.algolia.net/1/indexes/${encodeURIComponent(indexName)}/batch`,
    writeApiKey,
    {
      requests: products.map((product) => ({
        action: "updateObject",
        body: { ...product, objectID: product.id },
      })),
    },
    operation,
  );
}

export async function sendAllProductsToAlgolia(): Promise<void> {
  const products = await sql<SearchProduct[]>`
    SELECT
      products.id,
      products.name,
      products.description,
      products.price::text AS price,
      products.image_url,
      products.stock,
      categories.name AS category_name,
      products.is_active
    FROM public.products
    JOIN public.categories ON public.categories.id = products.category_id
    ORDER BY products.id ASC
  `;

  await sendProductsToIndex(products, "send products to the index");
}

export async function sendActiveProductsToAlgolia(): Promise<number> {
  getAlgoliaConfig();
  const products = await sql<SearchProduct[]>`
    SELECT
      products.id,
      products.name,
      products.description,
      products.price::text AS price,
      products.image_url,
      products.stock,
      categories.name AS category_name,
      products.is_active
    FROM public.products
    JOIN public.categories ON public.categories.id = products.category_id
    WHERE products.is_active = TRUE
    ORDER BY products.id ASC
  `;

  await sendProductsToIndex(products, "send active products to the index");

  return products.length;
}

export async function updateProductStockInAlgolia(
  productId: string,
  stock: number,
): Promise<void> {
  if (!productId.trim()) throw new Error("A product ID is required.");
  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new Error("Product stock must be a non-negative integer.");
  }

  const { appId, indexName, writeApiKey } = getAlgoliaConfig();
  await algoliaRequest(
    `https://${appId}.algolia.net/1/indexes/${encodeURIComponent(indexName)}/batch`,
    writeApiKey,
    {
      requests: [
        {
          action: "partialUpdateObject",
          body: { objectID: productId, stock, createIfNotExists: false },
        },
      ],
    },
    "update product stock",
  );
}
