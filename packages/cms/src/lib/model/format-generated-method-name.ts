import { pluralize } from "@medusajs/framework/utils"

/** The verbs of the methods Medusa generates on a module service for each of its models. */
export type GeneratedMethodVerb =
  | "list"
  | "listAndCount"
  | "create"
  | "update"
  | "delete"
  | "softDelete"
  | "restore"

/**
 * Names the method Medusa generates on a module service for a model: the verb, then the model's key in the
 * plural, `listTestPosts` for `list` and `TestPost`.
 *
 * @param verb - The method's verb.
 * @param key - The model's service key.
 * @returns The method's name.
 */
export const formatGeneratedMethodName = (
  verb: GeneratedMethodVerb,
  key: string
): string => `${verb}${pluralize(key)}`
