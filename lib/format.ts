export function formatPrice(price: number | string): string {
  const numericPrice =
    typeof price === "string" ? Number(price) : price;

  if (!Number.isFinite(numericPrice)) {
    return "0 kr";
  }

  return `${new Intl.NumberFormat("sv-SE", {
    maximumFractionDigits: 0,
  }).format(numericPrice)} kr`;
}
