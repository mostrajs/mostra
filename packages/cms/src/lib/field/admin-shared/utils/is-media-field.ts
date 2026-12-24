import type { AnyField } from "../types/field"
import { FieldType } from "../../../config/admin-shared"

/**
 * Tells whether a field holds media.
 *
 * @param field - The field.
 * @returns Whether its kind is `media`.
 */
export const isMediaField = ({ kind }: AnyField): boolean =>
  kind === FieldType.MEDIA
