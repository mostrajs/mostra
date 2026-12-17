import type { RegistryCollection } from "../../../lib/collection/types/collection"
import type { RegistryField } from "../../../lib/field/types/field"

/**
 * Builds the slug of a document from the source column of its slug field, through the field's
 * `serverTransform`. The slug looked up among the taken ones and the slug written both come from here, so
 * they are the same.
 *
 * @param collection - The document's collection.
 * @param field - Its slug field.
 * @param document - The values the source is read from.
 * @returns The slug, empty when the source gives none.
 */
export const buildSlug = (
  { slugTransforms }: Pick<RegistryCollection, "slugTransforms">,
  { name, from }: Pick<RegistryField, "name" | "from">,
  document: Record<string, unknown>
): string => {
  const source = from === undefined ? undefined : document[from]

  return typeof source === "string" ? slugTransforms[name](source) : ""
}
