import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import { isFilled, type Field } from "../../../../../lib/field/admin-shared"
import { isEmptyScope } from "../../../../../lib/document/admin-shared"
import type { ValidationScope } from "../../../../../lib/layout/admin-shared"
import type { LayoutPartState } from "../../../../components/manager-form-fields/layout/types/layout-part"
import { FieldRequired } from "../../../../../shared/field/constants/field-required"
import { FieldType } from "../../../../../lib/config/admin-shared"

/**
 * What a form says about an optional validation scope, by the values it has now: what the toolkit shows of
 * a part, and when the scope's fields are required.
 */
export type ScopeDescription = LayoutPartState & {
  /** When a field of the scope that every save requires has to be filled in now, as its label says. */
  required: Field["required"]
}

/**
 * Describes an optional validation scope, which a save takes empty or complete. While all of it is empty,
 * only a publish requires its fields, or nothing does in a collection without drafts. It tells an empty
 * scope and an empty field by the code a save is checked with. The labels never name a switch, as off is a
 * value a save accepts, and are empty when the scope has one field.
 *
 * @param collection - The collection's fields, and whether it has drafts.
 * @param scope - The scope.
 * @param formValues - The values of the form's fields.
 * @returns The description.
 */
export const describeScope = (
  { fields, drafts }: Pick<ClientCollection, "fields" | "drafts">,
  scope: ValidationScope,
  formValues: Record<string, unknown>
): ScopeDescription => {
  const requiredFields = fields.filter(
    (field) =>
      field.required === FieldRequired.ALWAYS &&
      scope.names.includes(field.name)
  )
  const isEmpty = isEmptyScope(scope, fields, formValues)

  return {
    requiredLabels:
      scope.names.length > 1
        ? requiredFields
            .filter(({ kind }) => kind !== FieldType.BOOLEAN)
            .map(({ label }) => label)
        : [],
    isIncomplete:
      !isEmpty &&
      requiredFields.some((field) => !isFilled(field, formValues[field.name])),
    required: !isEmpty
      ? FieldRequired.ALWAYS
      : drafts
        ? FieldRequired.PUBLISH
        : undefined,
  }
}
