import { loadEnvConfig } from "@next/env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

let productsApi: typeof import("../lib/products");
let closeDatabase: (() => Promise<void>) | undefined;

beforeAll(async () => {
  const originalNodeEnv = process.env.NODE_ENV;
  Reflect.set(process.env, "NODE_ENV", "development");
  try {
    loadEnvConfig(process.cwd(), true);
  } finally {
    if (originalNodeEnv === undefined) {
      Reflect.deleteProperty(process.env, "NODE_ENV");
    } else {
      Reflect.set(process.env, "NODE_ENV", originalNodeEnv);
    }
  }

  const { sql } = await import("../lib/db");
  closeDatabase = () => sql.end({ timeout: 5 });
  productsApi = await import("../lib/products");
}, 30_000);

afterAll(async () => {
  await closeDatabase?.();
});

describe("product database integration", () => {
  it(
    "gets all twelve products",
    async () => {
      const products = await productsApi.getProducts();

      expect(products).toHaveLength(12);
    },
    30_000,
  );

  it(
    "returns homepage products with a name, price, and image URL",
    async () => {
      const products = await productsApi.getProducts();

      expect(products.length).toBeGreaterThan(0);
      for (const product of products) {
        expect(product.name.trim()).not.toBe("");
        expect(product.price).toBeTruthy();
        expect(product.image_url.trim()).not.toBe("");
      }
    },
    30_000,
  );

  it(
    "gets the Floral, Sweet, and Woody categories",
    async () => {
      const categories = await productsApi.getCategories();

      expect(categories.map((category) => category.name)).toEqual([
        "Floral",
        "Sweet",
        "Woody",
      ]);
    },
    30_000,
  );

  it(
    "gets all five Floral products when filtering by category",
    async () => {
      const products = await productsApi.getProducts("Floral");

      expect(products).toHaveLength(5);
      expect(products.map((product) => product.name).sort()).toEqual([
        "Calm Evening",
        "Jasmine Night",
        "Lavender Dream",
        "Rose Garden",
        "Soft Morning",
      ]);
    },
    30_000,
  );

  it(
    "gets Soft Morning details with its category, price, and stock",
    async () => {
      const product = await productsApi.getProductById(
        "20000000-0000-4000-8000-000000000002",
      );

      expect(product).not.toBeNull();
      expect(product?.name).toBe("Soft Morning");
      expect(product?.category_name).toBe("Floral");
      expect(product?.price).toBeTruthy();
      expect(typeof product?.stock).toBe("number");
      expect(product?.stock).toBeGreaterThanOrEqual(0);
    },
    30_000,
  );

  it(
    "returns nothing when a product ID does not exist",
    async () => {
      const product = await productsApi.getProductById(
        "f0000000-0000-4000-8000-000000000001",
      );

      expect(product).toBeNull();
    },
    30_000,
  );
});
