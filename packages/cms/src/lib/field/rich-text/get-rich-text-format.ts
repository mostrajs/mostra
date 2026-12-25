import { MedusaError } from "@medusajs/framework/utils"
import type { RichTextFormat } from "../../config"
import type { AnyField } from "../admin-shared/types/field"

/**
 * Takes the format of a `richtext` field's editor, for code on the server, where the registry gives every such
 * field one. A field without it was copied between two steps, which drops functions, so the read or the write
 * stops here instead of losing the content.
 *
 * @param field - The `richtext` field, from the registry.
 * @returns The format.
 * @throws When the field has none.
 */
export const getRichTextFormat = ({
  name,
  format,
}: AnyField): RichTextFormat => {
  if (!format) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `The richtext field "${name}" has no format. Read the field from the registry in the step that uses it`
    )
  }

  return format
}
