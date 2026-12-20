import type { z as zod } from "@medusajs/framework/zod"
import { buildTextSchema } from "../../../../shared/sanitize/build-text-schema"
import { isOptionsHookSource } from "../utils/is-options-hook-source"
import type { AnyField } from "../types/field"

/**
 * Builds the schema of one option of a select or a combobox. It takes one of the values the config lists, or
 * any text from a hook. A hook's options are fetched in the browser and never reach the server.
 *
 * @param z - The Zod instance of the caller.
 * @param field - The select or combobox.
 * @returns The option's schema.
 */
export const buildOptionSchema = (
  z: typeof zod,
  field: AnyField
): zod.ZodType =>
  isOptionsHookSource(field.options)
    ? buildTextSchema(z, { multiline: false })
    : z.enum(
        (field.options ?? []).map(({ value }) => value) as [string, ...string[]]
      )
