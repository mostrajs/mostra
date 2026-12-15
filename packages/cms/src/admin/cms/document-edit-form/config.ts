import { z } from "zod"
import type { ClientBlock } from "../../../lib/block/types/block"
import type { ClientCollection } from "../../../lib/collection/types/collection"
import { buildDocumentSchema } from "../../../lib/document/build-document-schema"
import { mapDocumentBlocks } from "../../../lib/document/map-document-blocks"
import { buildFieldDefaults } from "../common/utils/build-field-defaults"
import { normalizeEmptyValue } from "../common/utils/normalize-empty-value"
import type { DocumentFormValues } from "../common/types/document-form"
import type { BlockPlace } from "../../../lib/document/types/document-shape"
import type { DocumentSchemaMode } from "../../../lib/document/types/document-schema"

/**
 * Turns a stored block into the values its card starts from: its id, its type, its fields' values and
 * its areas, already turned, an area without blocks as an empty list. A block of a type its area
 * does not allow keeps its id and type only, which is how a save sends it.
 *
 * @param block - The block as stored, its areas turned.
 * @param place - Where it sits: its area and its type.
 * @returns The block's form values.
 */
const buildBlockDefaults = (
  block: Record<string, unknown>,
  { area, type }: BlockPlace<ClientBlock>
): Record<string, unknown> => {
  const kept = { id: block.id, mostra_block_type: block.mostra_block_type }

  if (!type || !area.blocks.includes(type.slug)) {
    return kept
  }

  return {
    ...kept,
    ...buildFieldDefaults(type.fields, block),
    ...Object.fromEntries(
      type.areas.map(({ name }) => [name, block[name] ?? []])
    ),
  }
}

/**
 * Turns a stored document into the values its form starts from: its fields' values and each area's
 * blocks at any depth, an area without blocks as an empty list.
 *
 * @param collection - The document's collection, reduced to what the form edits, or whole for the values
 * of the whole document.
 * @param document - The document as the server returns it, or its latest version's content.
 * @returns The form's values.
 */
export const buildEditDefaults = (
  collection: ClientCollection,
  document: Record<string, unknown>
): DocumentFormValues => {
  const blocks = mapDocumentBlocks(collection, document, buildBlockDefaults)

  return {
    document: {
      ...buildFieldDefaults(collection.fields, document),
      ...Object.fromEntries(
        collection.areas.map(({ name }) => [name, blocks[name] ?? []])
      ),
    },
  }
}

/**
 * Sends every emptied input as `null`, the document's and its blocks' at any depth, and keeps each
 * area a list, an empty one included.
 *
 * @param collection - The document's collection.
 * @returns The preprocessor of the form's values.
 */
const emptyToNull =
  (collection: ClientCollection) =>
  (document: unknown): unknown => {
    const values = mapDocumentBlocks(
      collection,
      document as Record<string, unknown>,
      (block, { type }) =>
        Object.fromEntries(
          Object.entries(block).map(([column, value]) => [
            column,
            type?.areas.some(({ name }) => name === column)
              ? value
              : normalizeEmptyValue(value),
          ])
        )
    )

    return Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        collection.areas.some(({ name }) => name === key)
          ? value
          : normalizeEmptyValue(value),
      ])
    )
  }

/**
 * Builds the form's schema from the collection's schema, the one the server checks, over the fields and
 * areas the form edits: `shape` for a draft, `publish` for a published document, which keeps what its
 * publish required. An optional validation scope passes empty or complete, as on the server.
 *
 * @param collection - The document's collection, reduced to what the form edits.
 * @param mode - The schema's mode.
 * @returns The schema.
 */
export const buildEditSchema = (
  collection: ClientCollection,
  mode: DocumentSchemaMode
) =>
  // The document schema is built from the config at runtime, so its type is only the form's values.
  z.object({
    document: z.preprocess(
      emptyToNull(collection),
      // The form hands over only the part to check, so only the fields it holds are required.
      buildDocumentSchema(z, collection, {
        mode,
        partial: true,
        scopes: collection.validationScopes,
      })
    ),
  }) as unknown as z.ZodType<DocumentFormValues, DocumentFormValues>

/**
 * Builds the body of a save: the values to send and the number of the version the form edits.
 *
 * @param values - The values to send, the chosen files uploaded.
 * @param baseVersion - The number of the version the form edits; `null` for a document without versions.
 * @returns The body.
 */
export const buildUpdatePayload = (
  values: Record<string, unknown>,
  baseVersion: number | null
): Record<string, unknown> => ({
  ...values,
  mostra_base_version: baseVersion,
})

/**
 * Builds the body of a document's first save: its values without the fields left empty, so their
 * columns keep their defaults.
 *
 * @param values - The values to send, the chosen files uploaded.
 * @returns The body.
 */
export const buildCreatePayload = (
  values: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== null)
  )
