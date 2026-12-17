import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { isFilled } from "../../../../lib/field/utils/is-filled"
import { isInEmptyScope } from "../../../../lib/document/validation-scope/is-in-empty-scope"
import type { Field } from "../../../../lib/field/types/field"
import type { ValidationScope } from "../../../../lib/layout/types/validation-scope"

/** What a form says about an optional validation scope, by the values it has now. */
export type ScopeDescription = {
  /**
   * The labels of the fields to fill in once anything in the scope is, empty when the scope has no other
   * field. A switch is never among them, as off is a value a save accepts.
   */
  requiredLabels: string[]
  /** Whether something in the scope is filled in and a field every save requires is not. */
  isIncomplete: boolean
  /** When a field of the scope that every save requires has to be filled in now, as its label says. */
  required: Field["required"]
}

/**
 * Describes an optional validation scope, which a save takes empty or complete. While all of it is empty,
 * only a publish requires its fields, or nothing does in a collection without drafts. It tells an empty
 * scope and an empty field by the code a save is checked with.
 *
 * @param collection - The collection's fields, and whether it has drafts.
 * @param scope - The scope.
 * @param values - The values of the form's fields.
 * @returns The description.
 */
export const describeScope = (
  { fields, drafts }: Pick<ClientCollection, "fields" | "drafts">,
  scope: ValidationScope,
  values: Record<string, unknown>
): ScopeDescription => {
  const required = fields.filter(
    (field) => field.required === "always" && scope.names.includes(field.name)
  )
  const isEmpty = isInEmptyScope([scope], fields, scope.names[0], values)

  return {
    requiredLabels:
      scope.names.length > 1
        ? required
            .filter(({ kind }) => kind !== "boolean")
            .map(({ label }) => label)
        : [],
    isIncomplete:
      !isEmpty &&
      required.some((field) => !isFilled(field, values[field.name])),
    required: !isEmpty ? "always" : drafts ? "publish" : undefined,
  }
}
