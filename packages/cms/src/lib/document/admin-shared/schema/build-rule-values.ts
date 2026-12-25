import type { Zod } from "../types/document-schema"
import type { ModelValidation } from "../../../config/admin-shared"
import {
  type AnyField,
  isFilled,
  isReadableByRule,
} from "../../../field/admin-shared"
import { normalizeRuleValue } from "./utils/normalize-rule-value"

/**
 * Builds the values a model's rule gets: every field of the model by name. An empty value is `null` and a
 * date is its ISO text, as a field's schema gets them. A field whose issues are left out gives `null` too
 * when the rule cannot read its value, such as an option the config has dropped. Otherwise the rule would not
 * run and nothing would say so.
 *
 * @param z - The Zod instance of the caller.
 * @param rule - The rule.
 * @param fields - The model's fields.
 * @param fieldValues - The model's submitted values.
 * @param isSkipped - Tells whether the issues at a field are left out.
 * @returns The values, by field name.
 */
export const buildRuleValues = (
  z: Zod,
  rule: ModelValidation,
  fields: AnyField[],
  fieldValues: Record<string, unknown>,
  isSkipped: (name: string) => boolean
): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => {
      const { name } = field
      const value = fieldValues[name]

      if (!isFilled(field, value)) {
        return [name, null]
      }

      const ruleValue = normalizeRuleValue(value)
      const isUnreadable =
        isSkipped(name) && !isReadableByRule(z, rule, name, ruleValue)

      return [name, isUnreadable ? null : ruleValue]
    })
  )
