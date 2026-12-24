import type { CollectionConfig } from "../../config"
import type { ModelDescription } from "../../model"
import type { CollectionRelation } from "../admin-shared/types/collection"

/**
 * Builds the map of a collection's relations to the registered collections, by the relation's name, e.g.
 * `{ tags: { type: "manyToMany", collection: "tag" } }`. A relation's target is the collection that registers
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
    const targetCollection = collections.find(
      (collectionConfig) => collectionConfig.model.parse().name === target
    )

    if (targetCollection) {
      relations[name] = { type, collection: targetCollection.slug }
    }
  }

  return relations
}
