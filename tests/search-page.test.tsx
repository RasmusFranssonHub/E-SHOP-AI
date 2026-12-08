import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockSearchProducts } = vi.hoisted(() => ({
  mockSearchProducts: vi.fn(),
}));

vi.mock("../lib/integrations/search", () => ({
  searchProducts: mockSearchProducts,
}));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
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

import SearchPage from "../app/search/page";

const softMorning = {
  id: "product-1",
  name: "Soft Morning",
  description: "A gentle floral candle.",
  price: "249.00",
  image_url: "/soft-morning.jpg",
  stock: 20,
  category_name: "Floral",
  is_active: true,
};

beforeEach(() => {
  mockSearchProducts.mockReset();
});

describe("search page", () => {
  it("shows Algolia search results for the submitted query", async () => {
    mockSearchProducts.mockResolvedValue({
      hits: [softMorning],
      page: 0,
      nbPages: 1,
      nbHits: 1,
    });

    const page = await SearchPage({
      searchParams: Promise.resolve({ q: " floral " }),
    });
    const markup = renderToStaticMarkup(page);

    expect(mockSearchProducts).toHaveBeenCalledWith("floral", 0);
    expect(markup).toContain("Soft Morning");
    expect(markup).toContain('value="floral"');
  });

  it("loads three of twelve products on page 1 and shows four pages", async () => {
    mockSearchProducts.mockResolvedValue({
      hits: [
        softMorning,
        { ...softMorning, id: "product-2", name: "Calm Evening" },
        { ...softMorning, id: "product-3", name: "Amber Woods" },
      ],
      page: 0,
      nbPages: 4,
      nbHits: 12,
    });

    const page = await SearchPage({ searchParams: Promise.resolve({}) });
    const markup = renderToStaticMarkup(page);

    expect(mockSearchProducts).toHaveBeenCalledWith("", 0);
    expect(markup).toContain("Soft Morning");
    expect(markup).toContain("Page 1 of 4");
    expect(markup).toContain('href="/search?q=&amp;page=2"');
  });

  it("shows Invalid page for a non-numeric page without searching", async () => {
    const page = await SearchPage({
      searchParams: Promise.resolve({ q: "vanilla", page: "abc" }),
    });

    expect(renderToStaticMarkup(page)).toContain("Invalid page");
    expect(mockSearchProducts).not.toHaveBeenCalled();
  });

  it("shows Invalid page when the requested page is beyond the result pages", async () => {
    mockSearchProducts.mockResolvedValue({
      hits: [],
      page: 98,
      nbPages: 2,
      nbHits: 4,
    });

    const page = await SearchPage({
      searchParams: Promise.resolve({ q: "vanilla", page: "99" }),
    });

    expect(mockSearchProducts).toHaveBeenCalledWith("vanilla", 98);
    expect(renderToStaticMarkup(page)).toContain("Invalid page");
  });

  it("shows a message when no products match", async () => {
    mockSearchProducts.mockResolvedValue({
      hits: [],
      page: 0,
      nbPages: 0,
      nbHits: 0,
    });

    const page = await SearchPage({
      searchParams: Promise.resolve({ q: "missing" }),
    });

    expect(renderToStaticMarkup(page)).toContain("No products found");
  });

  it("shows a clear error if Algolia does not answer", async () => {
    mockSearchProducts.mockRejectedValue(
      new Error("Algolia did not respond while trying to search products."),
    );

    const page = await SearchPage({
      searchParams: Promise.resolve({ q: "floral" }),
    });

    expect(renderToStaticMarkup(page)).toContain(
      "Search is temporarily unavailable because Algolia did not respond. Please try again.",
    );
  });
});
