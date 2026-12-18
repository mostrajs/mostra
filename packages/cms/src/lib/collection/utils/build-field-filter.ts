import { productValidators } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../field/types/field"

/**
 * A filter's text value: one non-empty value, or a list of them, which matches any. A comma splits
 * nothing, as a value may hold one.
 */
const VALUES_FILTER = z
  .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
  .transform((value) => (Array.isArray(value) ? value : [value]))

/**
 * Builds the schema of a list's filter on a field, the Admin's and the store's alike: a boolean read
 * with Medusa's `booleanString`, and any other field's one value or several, read as a list.
 *
 * @param field - The field.
 * @returns The filter's schema.
 */
export const buildFieldFilter = ({ kind }: Pick<RegistryField, "kind">) =>
  kind === "boolean" ? productValidators.booleanString() : VALUES_FILTER
