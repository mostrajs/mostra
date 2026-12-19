import type { CollectionConfig } from "../../config/types/collection"
import type { ModelDescription } from "../../model/types/model-description"
import type { CollectionRelation } from "../types/collection"

/**
 * Builds the map of a collection's relations to the registered collections, by the relation's name, e.g.
 * `{ tags: { type: "manyToMany", target: "tag" } }`. A relation's target is the collection that registers
 * the model it points at. A relation to a model no collection registers, such as a block's or the area
 * model, is left out.
 *
 * @param model - The collection's model.
 * @param collections - Every collection's config.
 * @returns The relations by name.
 */
export const buildCollectionRelations = (
  model: ModelDescription,
  collections: CollectionConfig[]
): Record<string, CollectionRelation> => {
  const relations: Record<string, CollectionRelation> = {}

  for (const { name, type, target } of model.relations) {
    const collection = collections.find(
      (entry) => entry.model.parse().name === target
    )

    if (collection) {
      relations[name] = { type, target: collection.slug }
    }
  }

  return relations
}
