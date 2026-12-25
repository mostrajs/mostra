import { pluralize } from "@medusajs/framework/utils"
import type { GeneratedMethodVerb } from "./constants/generated-method-verb"

/**
 * Names the method Medusa generates on a module service for a model: the verb, then the model's key in the
 * plural, `listTestPosts` for `GeneratedMethodVerb.LIST` and `TestPost`.
 *
 * @param verb - The method's verb.
 * @param key - The model's service key.
 * @returns The method's name.
 */
export const formatGeneratedMethodName = (
  verb: GeneratedMethodVerb,
  key: string
): string => `${verb}${pluralize(key)}`
