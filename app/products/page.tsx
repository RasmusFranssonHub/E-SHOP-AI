import AuthHeader from "../../components/AuthHeader";
import { ProductCard } from "../../components/ProductCard";
import { getCategories, getProducts } from "../../lib/products";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type ProductsPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const [{ category: requestedCategory }, categories] = await Promise.all([
    searchParams,
    getCategories(),
  ]);
  const selectedCategory = categories.some(
    (category) => category.name === requestedCategory,
  )
    ? requestedCategory
    : undefined;
  const products = await getProducts(selectedCategory);

  return (
    <>
      <AuthHeader />
      <main className={styles.catalog}>
        <nav className={styles.categories} aria-label="Product categories">
          <a
            className={`${styles.categoryLink} ${
              selectedCategory === undefined ? styles.selected : ""
            }`}
            href="/products"
            aria-current={
              selectedCategory === undefined ? "page" : undefined
            }
          >
            All Products
          </a>
          {categories.map((category) => (
            <a
              key={category.id}
              className={`${styles.categoryLink} ${
                category.name === selectedCategory ? styles.selected : ""
              }`}
              href={`/products?category=${encodeURIComponent(category.name)}`}
              aria-current={
                category.name === selectedCategory ? "page" : undefined
              }
            >
              {category.name}
            </a>
          ))}
        </nav>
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
    </>
  );
}
