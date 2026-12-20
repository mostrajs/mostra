import type { RegistryField } from "../../field/types/field"
import type { ModelDescription } from "../../model/types/model-description"

/**
 * Builds the map from each `manyToMany` field's key of ids to the relation it writes and reads, e.g.
 * `{ tag_ids: "tags" }`. A `manyToMany` the config lists no field for is left out, so no read loads it.
 *
 * @param model - The collection's model.
 * @param fields - The collection's fields.
 * @returns The relations by key.
 */
export const buildIdsKeyRelations = (
  model: ModelDescription,
  fields: RegistryField[]
): Record<string, string> => {
  const fieldNames = new Set(fields.map(({ name }) => name))
  const relations: Record<string, string> = {}

  for (const { name, idsKey } of model.relations) {
    if (idsKey && fieldNames.has(idsKey)) {
      relations[idsKey] = name
    }
  }

  return relations
}
