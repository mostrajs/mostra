import type { ClientCollection } from "../../../lib/collection/types/collection"
import { listDocumentBlocks } from "../../../lib/document/blocks/list-document-blocks"
import type { Field } from "../../../lib/field/types/field"
import { isMediaField } from "../../../lib/field/utils/is-media-field"
import type { Media } from "../../../lib/media-provider/types/media"

/**
 * Tells whether a value is a media record, as a read puts it in place of a field's value.
 *
 * @param value - The value.
 * @returns Whether it is an object with an `id` and a `url`.
 */
const isMediaRecord = (value: unknown): value is Media =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Media).id === "string" &&
  typeof (value as Media).url === "string"

/**
 * Lists the records a read holds in place of the values of a document's media fields and its blocks',
 * at any depth.
 *
 * @param collection - The document's collection, with the block types its areas reach.
 * @param content - The document as read, with its areas under their names.
 * @returns The records.
 */
export const collectFormMedia = (
  collection: ClientCollection,
  content: Record<string, unknown>
): Media[] => {
  /**
   * Lists the records an object holds in its media fields.
   *
   * @param owner - The document or a block.
   * @param fields - Its fields.
   * @returns The records.
   */
  const recordsOf = (owner: Record<string, unknown>, fields: Field[]) =>
    fields.filter(isMediaField).flatMap(({ name }) => {
      const value = owner[name]
      return (Array.isArray(value) ? value : [value]).filter(isMediaRecord)
    })

  return [
    ...recordsOf(content, collection.fields),
    ...listDocumentBlocks(collection, content).flatMap(({ block, type }) =>
      type ? recordsOf(block, type.fields) : []
    ),
  ]
}
