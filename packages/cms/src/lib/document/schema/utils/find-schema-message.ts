import type { z as zod } from "@medusajs/framework/zod"

/**
 * Finds the first message of the schemas a value fails, in their order.
 *
 * @param schemas - The schemas to run, a missing one skipped.
 * @param value - The value they get.
 * @param params - The parse's own params, such as its message for an issue without one.
 * @returns The message, or `undefined` when the value passes them all.
 */
export const findSchemaMessage = (
  schemas: (zod.ZodType | undefined)[],
  value: unknown,
  params?: zod.core.ParseContext<zod.core.$ZodIssue>
): string | undefined => {
  for (const schema of schemas) {
    const result = schema?.safeParse(value, params)

    if (result && !result.success) {
      return result.error.issues[0]?.message
    }
  }

  return undefined
}
