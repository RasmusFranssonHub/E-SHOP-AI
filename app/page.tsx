import { sql } from "../lib/db";

type Product = {
  name: string;
  price: string;
};

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await sql<Product[]>`
    SELECT name, price
    FROM public.products
    ORDER BY name
  `;

  return (
    <main>
      <h1>SOLÉ Studio</h1>
      <p>A little warmth, every day.</p>
      <h2>Products</h2>
      {products.length > 0 ? (
        <ul>
          {products.map((product) => (
            <li key={product.name}>
              {product.name} — {product.price}
            </li>
          ))}
        </ul>
      ) : (
        <p>No products found.</p>
      )}
    </main>
  );
}