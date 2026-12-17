import type { ModelValidation } from "../../config/types/content-type"
import type { FieldSchemas } from "../../field/types/field-schemas"
import type { ValidationScope } from "../../layout/types/validation-scope"
import { validateScopeRule } from "./validate-scope-rule"

/**
 * Checks both rules of a singleton, the one of every save and the one of a publish, against its
 * validation scopes.
 *
 * @param rules - The singleton's `serverValidation` and `serverPublishValidation`.
 * @param scopes - Its validation scopes.
 * @param path - Where the config sits, for error messages.
 * @throws At the first field of several scopes a rule does not run with `null` in.
 */
export const validateScopeRules = (
  rules: FieldSchemas<ModelValidation>,
  scopes: ValidationScope[],
  path: string
): void => {
  validateScopeRule("serverValidation", rules.save, scopes, path)
  validateScopeRule("serverPublishValidation", rules.publish, scopes, path)
}
