// Product variations <-> the `allowedVariations` an offer stores:
// [{ title: "Size", selectedOption: "Large", price: 1200 }]. Empty means all.

/** Product variations with unnamed options removed. */
export const getVariationGroups = (product) =>
  (product?.variations ?? [])
    .map((group) => ({
      title: group.title || "Options",
      options: (group.options ?? [])
        .filter((option) => option.name?.trim())
        .map((option) => ({
          title: group.title || "Options",
          selectedOption: option.name,
          price: Number(option.price) || 0,
        })),
    }))
    .filter((group) => group.options.length > 0);

export const isSameVariation = (a, b) =>
  a.title === b.title && a.selectedOption === b.selectedOption;

/** Saved choices with current prices, without options the product no longer has. */
export function currentVariations(product, chosen = []) {
  if (!product) return chosen;
  return getVariationGroups(product)
    .flatMap((group) => group.options)
    .filter((option) => chosen.some((c) => isSameVariation(c, option)));
}

/** A variation's price is the full price, so it replaces the base price. */
export const priceWithVariations = (product, chosen = []) =>
  chosen.reduce((sum, v) => sum + (Number(v.price) || 0), 0) ||
  Number(product?.price) ||
  0;
