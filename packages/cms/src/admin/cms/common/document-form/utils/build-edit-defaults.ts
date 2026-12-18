import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import { mapDocumentBlocks } from "../../../../../lib/document/blocks/map-document-blocks"
import type { DocumentFormValues } from "../../types/document-form"
import { buildFieldDefaults } from "../../field/utils/build-field-defaults"
import { buildBlockDefaults } from "./build-block-defaults"

/**
 * Builds the values a document's form starts from: its fields' values and each area's blocks at any depth. An
 * area without blocks is an empty list. Before the document exists, its fields have their defaults.
 *
 * @param collection - The document's collection, reduced to what the form edits, or whole for the values
 * of the whole document.
 * @param document - The document as the server returns it, or its latest version's content. `null` before
 * a singleton's first save.
 * @returns The form's values.
 */
export const buildEditDefaults = (
  collection: ClientCollection,
  document: Record<string, unknown> | null
): DocumentFormValues => {
  const blocks = mapDocumentBlocks(
    collection,
    document ?? {},
    buildBlockDefaults
  )

  return {
    document: {
      ...buildFieldDefaults(collection.fields, document ?? undefined),
      ...Object.fromEntries(
        collection.areas.map(({ name }) => [name, blocks[name] ?? []])
      ),
    },
  }
}
