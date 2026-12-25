/**
 * The options hooks the plugin ships, by the name a field's config gives as `options: { hook }`: the
 * products and the product categories of Medusa's Admin API.
 */
export const BUILT_IN_OPTIONS_HOOKS = [
  "mostra:products",
  "mostra:product-categories",
] as const
