import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "../lib/format";
import type { Product } from "../lib/products";
import { ProductCardAddButton } from "./ProductCardAddButton";

import styles from "./ProductCard.module.css";

type ProductCardProps = {
  product: Product;
};

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <Link
        className={styles.productLink}
        href={`/products/${product.id}`}
        aria-label={`View ${product.name}`}
      >
        <div className={styles.imageWrapper}>
          <Image
            className={styles.image}
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 700px) 50vw, 25vw"
          />
        </div>
        <div className={styles.details}>
          <h2 className={styles.name}>{product.name.toUpperCase()}</h2>
          <p className={styles.description}>{product.description}</p>
          <p className={styles.price}>{formatPrice(product.price)}</p>
        </div>
      </Link>
      <ProductCardAddButton product={product} />
    </article>
  );
}
