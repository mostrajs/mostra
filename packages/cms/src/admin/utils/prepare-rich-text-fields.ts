import { findRichTextEditor } from "../../admin-extensions/registry"
import { isRichTextField, type Field } from "../../lib/field/admin-shared"
import type { AdminCollectionsResponse } from "../hooks/api/collections/collections"

/**
 * Gives a `richtext` field the format registered under its editor's name.
 *
 * @param field - A field of any kind.
 * @returns A copy of the field with its format. The field itself when it is of another kind, or when the Admin
 * does not have its editor.
 */
const prepareField = (field: Field): Field => {
  if (!isRichTextField(field) || !field.editor) {
    return field
  }

  const editor = findRichTextEditor(field.editor)

  return editor ? { ...field, format: editor.format } : field
}

/**
 * Puts back the `format` of every `richtext` field, of the collections and of their block types. The server
 * leaves the format out, as JSON holds no functions. The Admin's checks and views read it from the field.
 *
 * @param list - The collection list, its texts translated.
 * @returns A copy of the list with the formats the Admin has.
 */
export const prepareRichTextFields = (
  list: AdminCollectionsResponse<string>
): AdminCollectionsResponse<string> => {
  const collections = list.collections.map((collection) => {
    const fields = collection.fields.map(prepareField)
    const blocks = collection.blocks.map((block) => ({
      ...block,
      fields: block.fields.map(prepareField),
    }))

    return { ...collection, fields, blocks }
  })

  return { ...list, collections }
}
