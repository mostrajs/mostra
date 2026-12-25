import type { AnyField } from "../../../lib/field"

/**
 * Leaves out of each field the functions of its rich text editor, which JSON cannot hold. The Admin finds them
 * by the name in `editor`.
 *
 * @param fields - The fields of a collection or a block type.
 * @returns A copy of the fields without `format`.
 */
export const omitFieldFormats = <TField extends AnyField>(
  fields: TField[]
): Omit<TField, "format">[] =>
  fields.map(({ format: _format, ...field }) => field)
