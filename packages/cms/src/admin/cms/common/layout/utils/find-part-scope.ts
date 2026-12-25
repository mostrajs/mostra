import type { LayoutPart } from "../../../../components/manager-form-fields/layout/types/layout-part"
import { findOptionalScope } from "../../../../../lib/document/admin-shared"
import {
  listValidationScopes,
  type ValidationScope,
} from "../../../../../lib/layout/admin-shared"
import {
  type ClientText,
  type LayoutItemConfig,
  ValidationScopeMode,
} from "../../../../../lib/config/admin-shared"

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

  // The toolkit hands back the layout the CMS gave it, with the node types written as texts.
  const fields = part.fields as LayoutItemConfig<ClientText>[]

  // Laid out as a section, the part's own fields are in the one scope that is not optional.
  const own = listValidationScopes(
    [{ fields }],
    ValidationScopeMode.SECTION
  ).find(({ optional }) => !optional)

  // The part may show a slug too, which is a scope of its own.
  return findOptionalScope(scopes, own?.names ?? [])
}
