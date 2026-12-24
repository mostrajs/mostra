import { isFilled } from "../../../../lib/field/admin-shared"
import { isInEmptyScope } from "../../../../lib/document/admin-shared"
import type { ValidationScope } from "../../../../lib/layout/admin-shared"
import type { SectionCard } from "../types/section-card"
import { FieldType } from "../../../../lib/config/admin-shared"

/**
 * Tells whether a singleton's section has all it needs: a value in every required field, and as many blocks
 * in each area as its `minRows`. A required field of an optional validation scope, such as a tab with
 * `validationScope`, counts only while something in that scope is filled. A save does the same. A switch
 * always has a value, as one stored as `null` is off.
 *
 * @param card - The section's card, with its fields and areas.
 * @param scopes - The singleton's validation scopes.
 * @param shownValues - The stored document's values, or the defaults of its fields before the first save.
 * @returns Whether nothing is missing.
 */
export const isSectionComplete = (
  { fields, areas }: Pick<SectionCard, "fields" | "areas">,
  scopes: ValidationScope[],
  shownValues: Record<string, unknown>
): boolean =>
  fields.every(
    (field) =>
      !field.required ||
      field.kind === FieldType.BOOLEAN ||
      isFilled(field, shownValues[field.name]) ||
      isInEmptyScope(scopes, fields, field.name, shownValues)
  ) &&
  areas.every(
    ({ name, minRows = 0 }) =>
      ((shownValues[name] ?? []) as unknown[]).length >= minRows
  )
