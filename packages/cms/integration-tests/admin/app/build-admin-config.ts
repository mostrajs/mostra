import type { CollectionConfig } from "../../../src/lib/config/admin-shared/types/collection"
import type { Config } from "../../../src/lib/config/types/config"
import { buildRecipeTestConfig } from "../../modules/test-content/recipe-cms-config"
import { buildRecipeWithTabs } from "./utils/build-recipe-with-tabs"
import { buildFaqWithSections } from "./utils/build-faq-with-sections"
import { buildSettingsWithEdits } from "./utils/build-settings-with-edits"
import { buildTagWithGroup } from "./utils/build-tag-with-group"

/** What changes in the config of a collection, by its slug. */
const CHANGES: Record<
  string,
  (collection: CollectionConfig) => CollectionConfig
> = {
  recipe: buildRecipeWithTabs,
  faq: buildFaqWithSections,
  settings: buildSettingsWithEdits,
  tag: buildTagWithGroup,
}

/**
 * Builds the config the browser tests of the Admin run on. It is the one of the unit and the HTTP tests, with
 * the forms those tests do not need.
 *
 * @returns The config.
 */
export const buildAdminConfig = (): Config => {
  const config = buildRecipeTestConfig()

  return {
    ...config,
    collections: config.collections.map(
      (collection) => CHANGES[collection.slug]?.(collection) ?? collection
    ),
  }
}
