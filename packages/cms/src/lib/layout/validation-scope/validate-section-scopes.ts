import type { ValidationScopeMode } from "../../config/types/collection"
import type { ScopeNode } from "../types/validation-scope"
import { validateNodeScopes } from "./validate-node-scopes"

/**
 * Checks every `validationScope` in a form's sections. Only a tab, a collapsible or a group takes it, as
 * `true`. None does where the whole document or a block is checked together.
 *
 * @param sections - The `admin.sections`, their texts prepared and their tree checked.
 * @param scope - What the collection checks together, or `block` for the sections of a block's card.
 * @param path - Where the config sits, for error messages.
 * @throws At the first key that does not fit.
 */
export const validateSectionScopes = (
  sections: ScopeNode[],
  scope: ValidationScopeMode | "block",
  path: string
): void => {
  for (const section of sections) {
    validateNodeScopes(section, "section", scope, path)
  }
}
