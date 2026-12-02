import Link from "next/link";
import AddToCart from "./cart/add-to-cart";
import { sql } from "../lib/db";

type Product = {
  id: string;
  name: string;
  imageUrl: string;
  stock: number;
  price: string;
};

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await sql<Product[]>`
    SELECT id, name, price::text, image_url AS "imageUrl", stock
    FROM public.products
    WHERE is_active
    ORDER BY name
  `;

  return (
    <main>
      <h1>SOLÉ Studio</h1>
      <p>A little warmth, every day.</p>
      <Link href="/cart">Varukorg</Link>
      <h2>Products</h2>
      {products.length > 0 ? (
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              {product.name} — {product.price}{" "}
              <AddToCart product={product} />
            </li>
          ))}
        </ul>
      ) : (
        <p>No products found.</p>
      )}
    </main>
  );
}