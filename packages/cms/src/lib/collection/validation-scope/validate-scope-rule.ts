import { type ValidationKey, isReadableByRule } from "../../field"
import { type ModelValidation, buildConfigError } from "../../config"
import type { ValidationScope } from "../../layout"
import { z } from "@medusajs/framework/zod"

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
export const validateScopeRule = (
  key: ValidationKey,
  rule: ModelValidation | undefined,
  scopes: ValidationScope[],
  path: string
): void => {
  if (!rule) {
    return
  }

  const readFieldNames = Object.keys(rule.shape)
  const readScopes = scopes.filter(({ names }) =>
    names.some((name) => readFieldNames.includes(name))
  )

  if (readScopes.length < 2) {
    return
  }

  const refusedFieldName = readFieldNames.find(
    (name) => !isReadableByRule(z, rule, name, null)
  )

  if (refusedFieldName !== undefined) {
    throw buildConfigError(
      `${path}: "${key}" reads "${refusedFieldName}", which is empty until its validation scope is saved, so the rule must take null for it`
    )
  }
}
