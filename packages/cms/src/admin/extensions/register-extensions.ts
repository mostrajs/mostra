import { defineBuiltInOptionsHook } from "../../admin-extensions/registry"
import type { OptionsHook } from "../../admin-extensions/types/options-hook"
import { BUILT_IN_OPTIONS_HOOKS } from "../../lib/field/constants/built-in-options-hooks"
import { useProductCategoryOptions } from "./options-hooks/use-product-category-options"
import { useProductOptions } from "./options-hooks/use-product-options"

/**
 * The options hooks the plugin ships, one for each name in `BUILT_IN_OPTIONS_HOOKS`, which the
 * server's config check reads too. The type keeps the two lists the same.
 */
const OPTIONS_HOOKS: Record<
  (typeof BUILT_IN_OPTIONS_HOOKS)[number],
  OptionsHook
> = {
  "mostra:products": useProductOptions,
  "mostra:product-categories": useProductCategoryOptions,
}

/**
 * Registers the plugin's own Admin extensions under their `mostra:` names, as a host's extension file
 * registers its own. Runs once, when the module loads: the form and the read-only view import it, so
 * the extensions exist before either looks one up.
 */
const registerExtensions = (): void => {
  for (const name of BUILT_IN_OPTIONS_HOOKS) {
    defineBuiltInOptionsHook(name, OPTIONS_HOOKS[name])
  }
}

registerExtensions()
