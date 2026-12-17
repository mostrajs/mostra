import type { z as zod } from "@medusajs/framework/zod"
import type { ModelValidation } from "../../../config/types/content-type"

/**
 * Tells whether a model's rule still runs with a value in one of its fields. Zod does not run the rule's
 * `refine` when a field's schema refuses the type of the value. It runs the `refine` beside any other issue
 * of the field. The question goes to Zod itself, as JSON Schema hides a named schema and a coercion.
 *
 * @param z - The Zod instance of the caller.
 * @param rule - The model's rule.
 * @param name - The field's name.
 * @param value - The value the rule would get.
 * @returns Whether the rule runs. A field the rule does not name never stops it. Neither does a schema that
 * throws, as its error reaches the host without this check.
 */
export const isReadableByRule = (
  z: typeof zod,
  rule: ModelValidation,
  name: string,
  value: unknown
): boolean => {
  const schema = rule.shape[name]

  if (!schema) {
    return true
  }

  let isRun = false

  try {
    z.object({ [name]: schema })
      .refine(() => {
        isRun = true

        return true
      })
      .safeParse({ [name]: value })
  } catch {
    return true
  }

  return isRun
}
