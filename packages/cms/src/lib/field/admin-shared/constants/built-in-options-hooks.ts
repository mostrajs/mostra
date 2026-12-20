/**
 * The start of every name the plugin registers in the Admin, an options hook's or a field component's.
 * The names belong to the plugin: a host cannot register one, and the server knows each of them.
 */
export const PLUGIN_NAME_PREFIX = "mostra:"

/**
 * The options hooks the plugin ships, by the name a field's config gives as `options: { hook }`: the
 * products and the product categories of Medusa's Admin API.
 */
export const BUILT_IN_OPTIONS_HOOKS = [
  "mostra:products",
  "mostra:product-categories",
] as const
