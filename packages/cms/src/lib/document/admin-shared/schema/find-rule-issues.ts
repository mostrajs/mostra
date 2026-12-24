import type { z as zod } from "@medusajs/framework/zod"
import type { Zod } from "../types/document-schema"
import type { ModelValidation } from "../../../config/admin-shared"
import type { AnyField } from "../../../field/admin-shared"
import { buildRuleValues } from "./build-rule-values"

/**
 * Runs a model's rule over the submitted values and finds its issues.
 *
 * @param z - The Zod instance of the caller.
 * @param rule - The rule.
 * @param fields - The model's fields.
 * @param fieldValues - The model's submitted values.
 * @param isSkipped - Tells by an issue's first path key whether the issue is left out.
 * @returns The issues that stay, empty when the values pass.
 */
export const findRuleIssues = (
  z: Zod,
  rule: ModelValidation,
  fields: AnyField[],
  fieldValues: Record<string, unknown>,
  isSkipped: (key: PropertyKey | undefined) => boolean
): zod.core.$ZodIssue[] => {
  const ruleValues = buildRuleValues(z, rule, fields, fieldValues, isSkipped)
  const issues = rule.safeParse(ruleValues).error?.issues ?? []

  return issues.filter((issue) => !isSkipped(issue.path[0]))
}
