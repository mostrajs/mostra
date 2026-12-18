import type { LayoutPart } from "../../../../components/manager-form-fields/layout/types/layout-part"
import { findOptionalScope } from "../../../../../lib/document/validation-scope/find-optional-scope"
import { listValidationScopes } from "../../../../../lib/layout/validation-scope/list-validation-scopes"
import type { ValidationScope } from "../../../../../lib/layout/types/validation-scope"

/**
 * Finds the optional validation scope of a tab, a collapsible or a group with `validationScope`: the one
 * a save takes empty or complete.
 *
 * @param scopes - The collection's validation scopes.
 * @param part - The part, as the config lays it out.
 * @returns The scope, or `undefined` for a part that is no scope of its own, or that cannot be left empty.
 */
export const findPartScope = (
  scopes: ValidationScope[],
  part: LayoutPart
): ValidationScope | undefined => {
  if (!("validationScope" in part) || !part.validationScope) {
    return undefined
  }

  // Laid out as a section, the part's own fields are in the one scope that is not optional.
  const own = listValidationScopes([{ fields: part.fields }], "section").find(
    ({ optional }) => !optional
  )

  // The part may show a slug too, which is a scope of its own.
  return findOptionalScope(scopes, own?.names ?? [])
}
