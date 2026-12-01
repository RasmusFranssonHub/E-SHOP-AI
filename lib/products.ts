import { sql } from "./db";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: string;
  image_url: string;
};

export async function getAllProducts(): Promise<Product[]> {
  return sql<Product[]>`
    SELECT id, name, description, price, image_url
    FROM public.products
    WHERE is_active = TRUE
    ORDER BY id ASC
  `;
}
