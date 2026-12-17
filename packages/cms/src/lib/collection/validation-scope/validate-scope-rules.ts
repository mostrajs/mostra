import { z } from "@medusajs/framework/zod"
import { buildConfigError } from "../../config/build-config-error"
import type { ModelValidation } from "../../config/types/content-type"
import { isReadableByRule } from "../../field/server-validation/utils/is-readable-by-rule"
import type {
  FieldSchemas,
  ValidationKey,
} from "../../field/types/field-schemas"
import type { ValidationScope } from "../../layout/types/validation-scope"

/**
 * Checks one of a singleton's rules: when it reads fields of several validation scopes, it runs with `null`
 * in each of them. A scope nobody has saved gives the rule `null`. Zod does not run a rule whose object
 * refuses a value, so a broken rule would pass without a word.
 *
 * @param key - The config's key the rule sits under.
 * @param rule - The rule, an object of the singleton's fields, or `undefined` without one.
 * @param scopes - The singleton's validation scopes.
 * @param path - Where the config sits, for error messages.
 * @throws At the first field the rule does not run with `null` in.
 */
const validateScopeRule = (
  key: ValidationKey,
  rule: ModelValidation | undefined,
  scopes: ValidationScope[],
  path: string
): void => {
  if (!rule) {
    return
  }

  const read = Object.keys(rule.shape)
  const readScopes = scopes.filter(({ names }) =>
    names.some((name) => read.includes(name))
  )

  if (readScopes.length < 2) {
    return
  }

  const refused = read.find((name) => !isReadableByRule(z, rule, name, null))

  if (refused !== undefined) {
    throw buildConfigError(
      `${path}: "${key}" reads "${refused}", which is empty until its validation scope is saved, so the rule must take null for it`
    )
  }
}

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
