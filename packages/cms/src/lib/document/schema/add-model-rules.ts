import type { Zod, ObjectSchema, FieldRules } from "../types/document-schema"
import type { AnyField } from "../../field/types/field"
import { listModeSchemas } from "./utils/list-mode-schemas"
import { isChecked } from "./utils/is-checked"
import { buildRuleValues } from "./build-rule-values"
import { isObjectPayload } from "./utils/is-object-payload"

/**
 * Adds to an object's schema its model's own rules over its fields together. The rule of every save comes
 * first. The rule of a publish follows at a publish, only when no issue of the first stays. A rule runs once
 * no checked field of the model has an issue, so a field is reported once. It runs beside the issues of
 * anything else, a block's included. It gets every field, those outside `checked` too. An issue whose path
 * starts with a field lands at that field, and any other at the object. With `skipUnchecked`, an issue at a
 * field outside `checked` is left out. The rules need the values once the server filled them, so a
 * `beforeFill` check leaves them to the server's later check. A `partial` check leaves out the document's
 * rules alone, as a block is checked whole.
 *
 * @param z - The Zod instance of the caller.
 * @param schema - The object's schema, its field rules included.
 * @param fields - The model's fields.
 * @param rules - How the fields are checked, with the model's schemas on the server.
 * @returns The schema with the rules, or as it was without any.
 */
export const addModelRules = (
  z: Zod,
  schema: ObjectSchema,
  fields: AnyField[],
  { mode, beforeFill, partial, checked, skipUnchecked, schemas }: FieldRules
): ObjectSchema => {
  const modelRules = listModeSchemas(mode, schemas?.model).filter(
    (rule) => rule !== undefined
  )
  /**
   * Tells whether an issue's first path key names one of the fields, so the issue goes to that field.
   *
   * @param key - The key.
   * @returns Whether it is a field's name.
   */
  const isField = (key: PropertyKey | undefined) =>
    fields.some(({ name }) => name === key)
  /**
   * Tells whether an issue waits for another save, the one that checks the field it is at.
   *
   * @param key - The issue's first path key.
   * @returns Whether the issue is left out.
   */
  const isSkipped = (key: PropertyKey | undefined) =>
    Boolean(skipUnchecked) && isField(key) && !isChecked(checked, String(key))

  if (!modelRules.length || beforeFill || partial) {
    return schema
  }

  return schema.superRefine(
    (values: Record<string, unknown>, context) => {
      for (const rule of modelRules) {
        const ruleValues = buildRuleValues(z, rule, fields, values, isSkipped)
        const issues = (rule.safeParse(ruleValues).error?.issues ?? []).filter(
          (issue) => !isSkipped(issue.path[0])
        )

        for (const issue of issues) {
          context.addIssue({
            code: "custom",
            path: isField(issue.path[0]) ? [issue.path[0]] : [],
            message: issue.message,
          })
        }

        if (issues.length) {
          return
        }
      }
    },
    {
      when: (payload) =>
        isObjectPayload(payload) &&
        !payload.issues.some((issue) => isField(issue.path?.[0])),
    }
  )
}
