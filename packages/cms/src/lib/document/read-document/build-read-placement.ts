import { listReachableBlocks } from "../../block/list-reachable-blocks"
import type { RegistryCollection } from "../../collection/types/collection"
import type { ReadPlacement } from "../types/read-placement"
import type { Registry } from "../../registry/types/registry"
import { isMediaField } from "../../field/utils/is-media-field"
import { isRichTextField } from "../../field/utils/is-rich-text-field"

/**
 * Builds the placement of what a read turns in a collection's documents: the collection's media and
 * `richtext` fields, its areas, and every block type the areas reach at any depth. Each type has its areas
 * and its own media and `richtext` fields. A type without such fields is kept, as the blocks in its areas may
 * have some.
 *
 * @param registry - The registry.
 * @param collection - The collection.
 * @returns The placement, with no fields when the collection has neither media nor rich text.
 */
export const buildReadPlacement = (
  registry: Registry,
  collection: RegistryCollection
): ReadPlacement => ({
  mediaFields: collection.fields.filter(isMediaField),
  richTextFields: collection.fields.filter(isRichTextField),
  areas: collection.areas,
  // Only the plain keys, as one step passes the placement to another, and a registry block has functions.
  blocks: listReachableBlocks(collection.areas, registry.blocks).map(
    ({ slug, areas, fields }) => ({
      slug,
      areas,
      mediaFields: fields.filter(isMediaField),
      richTextFields: fields.filter(isRichTextField),
    })
  ),
})
