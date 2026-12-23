import type { BlockConfig } from "./block"
import type { CollectionConfig } from "../admin-shared/types/collection"
import type { FieldDefaults } from "./field-defaults"

/**
 * The values of a config that every block type and collection reads while the registry is prepared,
 * resolved and checked once.
 */
export type ConfigContext = {
  /** Every block type's config, which an area may allow and a relationship may name. */
  blocks: BlockConfig[]
  /** Every collection's config, in config order, which a relationship may name. */
  collections: CollectionConfig[]
  /** What the config gives every field. */
  fieldDefaults: FieldDefaults
  /** How deep a document's areas can nest. */
  maxDepth: number
  /** The base language as Medusa spells it, `null` when the config names none. */
  defaultLocale: string | null
  /** The config's `admin.translationNs`, which a text's `t` takes. */
  translationNs?: string
}
