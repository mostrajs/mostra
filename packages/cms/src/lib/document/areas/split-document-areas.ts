import type { RegistryCollection } from "../../collection"
import type { SubmittedBlock } from "../admin-shared/types/document-write"

/**
 * Splits a document's values from its areas, as the areas are written to rows of their own.
 *
 * @param collection - The document's collection, whose areas are taken out.
 * @param document - The document's values, with its areas under their names.
 * @returns The values without the areas, and each area the document has, under its name.
 */
export const splitDocumentAreas = (
  collection: RegistryCollection,
  document: Record<string, unknown>
): {
  ownValues: Record<string, unknown>
  areas: Record<string, SubmittedBlock[]>
} => {
  const ownValues = { ...document }
  const areas: Record<string, SubmittedBlock[]> = {}

  for (const { name } of collection.areas) {
    if (name in ownValues) {
      areas[name] = ownValues[name] as SubmittedBlock[]
      delete ownValues[name]
    }
  }

  return { ownValues, areas }
}
