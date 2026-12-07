import { ProductCard } from "../../components/ProductCard";
import { searchProducts } from "../../lib/integrations/search";

import catalogStyles from "../products/page.module.css";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type SearchPageProps = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

function parsePage(pageValue?: string): number {
  const parsedPage = Number(pageValue);
  return Number.isSafeInteger(parsedPage) && parsedPage >= 0 ? parsedPage : 0;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", page: pageValue } = await searchParams;
  const query = q.trim();
  let results: Awaited<ReturnType<typeof searchProducts>> | undefined;
  let errorMessage: string | null = null;

  try {
    results = await searchProducts(query, parsePage(pageValue));
  } catch {
    errorMessage =
      "Search is temporarily unavailable because Algolia did not respond. Please try again.";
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

      {errorMessage ? (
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
                    href={`/search?q=${encodeURIComponent(query)}&page=${results.page - 1}`}
                  >
                    Previous
                  </a>
                )}
                <span>
                  Page {results.page + 1} of {results.nbPages}
                </span>
                {results.page + 1 < results.nbPages && (
                  <a
                    href={`/search?q=${encodeURIComponent(query)}&page=${results.page + 1}`}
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
