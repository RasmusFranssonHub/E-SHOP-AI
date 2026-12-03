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
};

export async function getCategories(): Promise<Category[]> {
  return sql<Category[]>`
    SELECT id, name
    FROM public.categories
    ORDER BY name ASC
  `;
}

export async function getProducts(categoryName?: string): Promise<Product[]> {
  if (categoryName) {
    return sql<Product[]>`
      SELECT products.id, products.name, products.description, products.price, products.image_url
      FROM public.products
      JOIN public.categories ON public.categories.id = products.category_id
      WHERE products.is_active = TRUE
        AND public.categories.name = ${categoryName}
      ORDER BY products.id ASC
    `;
  }

  return sql<Product[]>`
    SELECT products.id, products.name, products.description, products.price, products.image_url
    FROM public.products
    WHERE products.is_active = TRUE
    ORDER BY products.id ASC
  `;
}
