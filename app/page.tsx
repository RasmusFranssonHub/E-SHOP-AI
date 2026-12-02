import Link from "next/link";
import AddToCart from "./cart/add-to-cart";
import { sql } from "../lib/db";
import LogoutButton from "../components/LogoutButton";
import { createClient } from "../lib/supabase/server";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  imageUrl: string;
  stock: number;
  price: string;
};

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getClaims();
  const authUnavailable =
    authError && authError.name !== "AuthSessionMissingError";

  if (authUnavailable) {
    console.error(
      "Could not check authentication.",
      authError.code,
      authError.status
    );
  }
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
      {authUnavailable ? (
        <p role="alert">Kunde inte kontrollera inloggningsstatus.</p>
      ) : authData?.claims ? (
        <>
  <Link href="/profile">My profile</Link>
  <LogoutButton />
</>
      ) : null}
    </main>
  );
}