import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { mockAddToCart } = vi.hoisted(() => ({
  mockAddToCart: vi.fn(),
}));

vi.mock("../app/cart/cart-store", () => ({
  addToCart: mockAddToCart,
}));

vi.mock("next/image", () => ({
  default: ({ fill: _fill, ...props }: React.ComponentProps<"img"> & { fill?: boolean }) => (
    <img {...props} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { ProductCard } from "../components/ProductCard";
import {
  addProductToCart,
  ProductCardAddButton,
} from "../components/ProductCardAddButton";
import type { Product } from "../lib/products";

const product: Product = {
  id: "product-1",
  name: "Vanilla Glow",
  description: "A warm vanilla candle.",
  price: "149.00",
  image_url: "/images/products/vanilla-glow.png",
  stock: 5,
};

describe("product card add-to-cart button", () => {
  it("adds one item with the database price string", () => {
    mockAddToCart.mockReturnValue(true);

    addProductToCart(product);

    expect(mockAddToCart).toHaveBeenCalledWith(
      {
        id: product.id,
        name: product.name,
        price: "149.00",
        imageUrl: product.image_url,
        stock: product.stock,
      },
      1,
    );
  });

  it("shows a disabled Out of stock button when stock is zero", () => {
    const markup = renderToStaticMarkup(
      <ProductCardAddButton product={{ ...product, stock: 0 }} />,
    );

    expect(markup).toContain("disabled");
    expect(markup).toContain("Out of stock");
  });

  it("keeps the add button outside the product page link", () => {
    const markup = renderToStaticMarkup(<ProductCard product={product} />);

    expect(markup).toMatch(/<a\b[^>]*>[\s\S]*?<\/a><div[^>]*><button/);
  });
});
