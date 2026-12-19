import type { RegistryCollection } from "../../collection/types/collection"
import type { ReadPlacement } from "../types/read-placement"
import type { Registry } from "../../registry/types/registry"
import { isMediaField } from "../../field/utils/is-media-field"
import { isRichTextField } from "../../field/utils/is-rich-text-field"

/**
 * Builds the placement of a related document for each relation of a collection to a registered collection:
 * the target's media and `richtext` fields, and no areas, as a related document is read without them.
 *
 * @param registry - The registry.
 * @param collection - The collection whose relations a read follows.
 * @returns The placements, by the relation's name.
 */
export const buildRelationPlacements = (
  registry: Registry,
  collection: Pick<RegistryCollection, "relations">
): Record<string, ReadPlacement> => {
  const placements: Record<string, ReadPlacement> = {}

  for (const [name, { target }] of Object.entries(collection.relations)) {
    const { fields } = registry.collections[target]

    placements[name] = {
      mediaFields: fields.filter(isMediaField),
      richTextFields: fields.filter(isRichTextField),
      areas: [],
      blocks: [],
    }
  }

  return placements
}
