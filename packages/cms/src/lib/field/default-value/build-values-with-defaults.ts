import { findDefaultValue } from "../admin-shared/default-value/utils/find-default-value"
import type { AnyField } from "../admin-shared/types/field"

/**
 * Builds the values of a new document or a new block with every field they leave out. The field gets its
 * default, or `null` when it starts empty, so the model's own default never reaches a listed column. A value
 * that is sent stays, `null` included.
 *
 * @param fields - The model's fields.
 * @param documentValues - The submitted values, which may hold more than the fields.
 * @returns The values with every field.
 */
export const buildValuesWithDefaults = (
  fields: AnyField[],
  documentValues: Record<string, unknown>
): Record<string, unknown> => ({
  ...documentValues,
  ...Object.fromEntries(
    fields
      .filter(({ name }) => documentValues[name] === undefined)
      .map((field) => [field.name, findDefaultValue(field) ?? null])
  ),
})
