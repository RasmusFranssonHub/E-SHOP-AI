import Image from "next/image";
import { notFound } from "next/navigation";

import AddToCartForm from "../../../components/AddToCartForm";
import AuthHeader from "../../../components/AuthHeader";
import { formatPrice } from "../../../lib/format";
import { getProductById } from "../../../lib/products";
import catalogStyles from "../page.module.css";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type ProductDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  return (
    <>
      <AuthHeader />
      <main className={`${catalogStyles.catalog} ${styles.page}`}>
        <article className={styles.product}>
          <div className={styles.imageWrapper}>
            <Image
              className={styles.image}
              src={product.image_url}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 700px) 100vw, 62vw"
            />
          </div>
          <div className={styles.details}>
            <p className={styles.category}>{product.category_name}</p>
            <h1 className={styles.name}>{product.name.toUpperCase()}</h1>
            <p className={styles.price}>{formatPrice(product.price)}</p>
            <p className={styles.description}>{product.description}</p>
            <p className={styles.stock}>
              {product.stock > 0
                ? `${product.stock} in stock`
                : "Out of stock"}
            </p>
            <AddToCartForm
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                imageUrl: product.image_url,
                stock: product.stock,
              }}
            />
          </div>
        </article>
      </main>
    </>
  );
}
