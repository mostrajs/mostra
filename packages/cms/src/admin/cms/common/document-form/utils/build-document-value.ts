import type { ClientBlock } from "../../../../../lib/block/types/block"
import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import { mapDocumentBlocks } from "../../../../../lib/document/blocks/map-document-blocks"
import type { BlockPlace } from "../../../../../lib/document/types/document-shape"
import type {
  BlockValue,
  DocumentValue,
} from "../../../../../admin-extensions/types/document-value"

/**
 * Picks the values of the fields a config lists, of those the form holds.
 *
 * @param fields - The fields the config lists.
 * @param values - The values the form holds.
 * @returns The values, by field name.
 */
const pickFields = (
  fields: { name: string }[],
  values: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in values)
      .map(({ name }) => [name, values[name]])
  )

/**
 * Builds the block a component reads from a block of the form: its type's slug, the fields its type
 * lists and its areas, already turned. A block whose type the collection does not know has neither.
 *
 * @param block - The block as the form holds it, its areas turned.
 * @param place - Its type.
 * @returns The block as a component reads it.
 */
const buildBlockValue = (
  block: Record<string, unknown>,
  { type }: BlockPlace<ClientBlock>
): Record<string, unknown> => ({
  type: block.mostra_block_type,
  fields: type ? pickFields(type.fields, block) : {},
  areas: Object.fromEntries(
    (type?.areas ?? []).map(({ name }) => [
      name,
      Array.isArray(block[name]) ? block[name] : [],
    ])
  ),
})

/**
 * Turns a document form's values into the document a component reads: the document's fields and each
 * area's blocks, with their areas at any depth. It is the one place that knows how the form holds
 * them. A field or an area the form does not hold comes from the stored values, so a component reads
 * the whole document.
 *
 * @param collection - The collection the document belongs to, whole.
 * @param document - The form's `document` values.
 * @param storedValues - The stored document's values, in the form's shape. A new document has none.
 * @returns The document as a component reads it.
 */
export const buildDocumentValue = (
  collection: ClientCollection,
  document: Record<string, unknown>,
  storedValues: Record<string, unknown> = {}
): DocumentValue => {
  const values = { ...storedValues, ...document }
  const blocks = mapDocumentBlocks(collection, values, buildBlockValue)

  return {
    fields: pickFields(collection.fields, values),
    areas: Object.fromEntries(
      collection.areas.map(({ name }) => [
        name,
        (Array.isArray(blocks[name]) ? blocks[name] : []) as BlockValue[],
      ])
    ),
  }
}
