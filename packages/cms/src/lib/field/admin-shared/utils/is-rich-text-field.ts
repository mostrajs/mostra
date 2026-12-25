import type { AnyField } from "../types/field"
import { FieldType } from "../../../config/admin-shared"

/**
 * Tells whether a field holds rich text.
 *
 * @param field - The field.
 * @returns Whether its kind is `richtext`.
 */
export const isRichTextField = ({ kind }: AnyField): boolean =>
  kind === FieldType.RICHTEXT
