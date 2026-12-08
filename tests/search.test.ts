import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { databaseProducts } = vi.hoisted(() => ({
  databaseProducts: [
  {
    id: "product-1",
    name: "Soft Morning",
    description: "A gentle floral candle.",
    price: "249.00",
    image_url: "/soft-morning.jpg",
    stock: 20,
    category_name: "Floral",
    is_active: true,
  },
  {
    id: "product-inactive",
    name: "Retired Candle",
    description: "An inactive candle.",
    price: "199.00",
    image_url: "/retired.jpg",
    stock: 0,
    category_name: "Woody",
    is_active: false,
  },
  ],
}));

vi.mock("../lib/db", () => ({
  sql: vi.fn(async (query: TemplateStringsArray) =>
    query.join("").includes("products.is_active = TRUE")
      ? databaseProducts.filter((product) => product.is_active)
      : databaseProducts,
  ),
}));

import {
  searchProducts,
  sendActiveProductsToAlgolia,
  sendAllProductsToAlgolia,
  updateProductStockInAlgolia,
} from "../lib/integrations/search";

const env = {
  ALGOLIA_APP_ID: "test-app",
  ALGOLIA_INDEX_NAME: "products",
  ALGOLIA_SEARCH_KEY: "search-secret",
  ALGOLIA_WRITE_KEY: "write-secret",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  Object.assign(process.env, env);
  vi.stubGlobal("fetch", vi.fn());
});

describe("Algolia product integration", () => {
  it("searches three products per page with the server search key", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ hits: [], page: 1, nbPages: 3, nbHits: 5 }),
    );

    const result = await searchProducts("floral", 1);
    const [url, request] = vi.mocked(fetch).mock.calls[0];

    expect(result.page).toBe(1);
    expect(url).toBe("https://test-app-dsn.algolia.net/1/indexes/products/query");
    expect(JSON.parse(String(request?.body))).toMatchObject({
      query: "floral",
      page: 1,
      hitsPerPage: 3,
    });
    expect(new Headers(request?.headers).get("x-algolia-api-key")).toBe(
      "search-secret",
    );
  });

  it("searches normally for an empty query without an unconfigured facet filter", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ hits: [], page: 0, nbPages: 2, nbHits: 4 }),
    );

    await searchProducts("");
    const [, request] = vi.mocked(fetch).mock.calls[0];
    const payload = JSON.parse(String(request?.body));

    expect(payload).toMatchObject({ query: "", hitsPerPage: 3, page: 0 });
    expect(payload).not.toHaveProperty("filters");
  });

  it("sends every database product to the index using the write key", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ taskID: 1 }));

    await sendAllProductsToAlgolia();
    const [url, request] = vi.mocked(fetch).mock.calls[0];
    const payload = JSON.parse(String(request?.body));

    expect(url).toBe("https://test-app.algolia.net/1/indexes/products/batch");
    expect(payload.requests).toHaveLength(2);
    expect(payload.requests[0]).toMatchObject({
      action: "updateObject",
      body: { objectID: "product-1", stock: 20 },
    });
    expect(new Headers(request?.headers).get("x-algolia-api-key")).toBe(
      "write-secret",
    );
  });

  it("syncs only active products for the terminal sync", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ taskID: 3 }));

    const count = await sendActiveProductsToAlgolia();
    const [, request] = vi.mocked(fetch).mock.calls[0];
    const payload = JSON.parse(String(request?.body));

    expect(count).toBe(1);
    expect(payload.requests).toHaveLength(1);
    expect(payload.requests[0].body.objectID).toBe("product-1");
  });

  it("updates only the selected product stock", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ taskID: 2 }));

    await updateProductStockInAlgolia("product-1", 7);
    const [, request] = vi.mocked(fetch).mock.calls[0];

    expect(JSON.parse(String(request?.body)).requests[0]).toMatchObject({
      action: "partialUpdateObject",
      body: { objectID: "product-1", stock: 7, createIfNotExists: false },
    });
  });

  it("reports a clear error when Algolia is unreachable", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("network details"));

    await expect(searchProducts("floral")).rejects.toThrow(
      "Algolia did not respond while trying to search products.",
    );
  });

  it("rejects invalid stock before contacting Algolia", async () => {
    await expect(updateProductStockInAlgolia("product-1", -1)).rejects.toThrow(
      "Product stock must be a non-negative integer.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
