import { ProductCard } from "../../components/ProductCard";
import { searchProducts } from "../../lib/integrations/search";
import { z } from "zod";

import catalogStyles from "../products/page.module.css";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type SearchPageProps = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

const pageSchema = z.coerce.number().int().positive().safe();

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", page: pageValue } = await searchParams;
  const query = q.trim();
  const parsedPage = pageSchema.safeParse(pageValue ?? "1");
  const currentPage = parsedPage.success ? parsedPage.data : 1;
  let results: Awaited<ReturnType<typeof searchProducts>> | undefined;
  let errorMessage: string | null = null;
  let invalidPage = !parsedPage.success;

  if (parsedPage.success) {
    try {
      results = await searchProducts(query, currentPage - 1);
      if (results.nbPages > 0 && currentPage > results.nbPages) {
        invalidPage = true;
        results = undefined;
      }
    } catch {
      errorMessage =
        "Search is temporarily unavailable because Algolia did not respond. Please try again.";
    }
  }

  return (
    <main className={catalogStyles.catalog}>
      <h1 className={styles.title}>Search products</h1>
      <form className={styles.searchForm} action="/search" method="get">
        <label className={styles.searchLabel} htmlFor="product-search">
          Search candles
        </label>
        <div className={styles.searchControls}>
          <input
            className={styles.searchInput}
            id="product-search"
            type="search"
            name="q"
            placeholder="Enter a product name or scent"
            defaultValue={query}
          />
          <button className={styles.searchButton} type="submit">
            Search
          </button>
        </div>
      </form>

      {invalidPage ? (
        <p className={catalogStyles.empty}>Invalid page</p>
      ) : errorMessage ? (
        <p className={styles.message} role="alert">
          {errorMessage}
        </p>
      ) : results ? (
        results.hits.length === 0 ? (
          <p className={catalogStyles.empty}>No products found</p>
        ) : (
          <>
            <div className={catalogStyles.grid}>
              {results.hits.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {results.nbPages > 1 && (
              <nav className={styles.pagination} aria-label="Search pages">
                {results.page > 0 && (
                  <a
                    href={`/search?q=${encodeURIComponent(query)}&page=${currentPage - 1}`}
                  >
                    Previous
                  </a>
                )}
                <span>
                  Page {currentPage} of {results.nbPages}
                </span>
                {currentPage < results.nbPages && (
                  <a
                    href={`/search?q=${encodeURIComponent(query)}&page=${currentPage + 1}`}
                  >
                    Next
                  </a>
                )}
              </nav>
            )}
          </>
        )
      ) : null}
    </main>
  );
}
