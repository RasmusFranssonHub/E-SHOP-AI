import { ProductCard } from "../../components/ProductCard";
import { getAllProducts } from "../../lib/products";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await getAllProducts();

  return (
    <main className={styles.catalog}>
      {products.length === 0 ? (
        <p className={styles.empty}>No products available.</p>
      ) : (
        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
