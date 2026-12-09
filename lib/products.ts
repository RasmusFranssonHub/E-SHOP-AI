import { sql } from "./db";

export type Category = {
  id: string;
  name: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  price: string;
  image_url: string;
  stock: number;
};

export type ProductDetails = Product & {
  category_name: string;
};

export async function getCategories(): Promise<Category[]> {
  return sql<Category[]>`
    SELECT id, name
    FROM public.categories
    ORDER BY name ASC
  `;
}

export async function getProductById(id: string): Promise<ProductDetails | null> {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }

  const [product] = await sql<ProductDetails[]>`
    SELECT
      products.id,
      products.name,
      products.description,
      products.price,
      products.image_url,
      products.stock,
      categories.name AS category_name
    FROM public.products
    JOIN public.categories ON public.categories.id = products.category_id
    WHERE products.id = ${id}
      AND products.is_active = TRUE
    LIMIT 1
  `;

  return product ?? null;
}

export async function getProducts(categoryName?: string): Promise<Product[]> {
  if (categoryName) {
    return sql<Product[]>`
      SELECT products.id, products.name, products.description, products.price::text AS price, products.image_url, products.stock
      FROM public.products
      JOIN public.categories ON public.categories.id = products.category_id
      WHERE products.is_active = TRUE
        AND public.categories.name = ${categoryName}
      ORDER BY products.id ASC
    `;
  }

  return sql<Product[]>`
    SELECT products.id, products.name, products.description, products.price::text AS price, products.image_url, products.stock
    FROM public.products
    WHERE products.is_active = TRUE
    ORDER BY products.id ASC
  `;
}
