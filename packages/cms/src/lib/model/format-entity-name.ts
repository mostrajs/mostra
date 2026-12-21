import { camelToSnakeCase } from "@medusajs/framework/utils"

/**
 * Names a module's model as Query and a linkable key name it: in snake_case, `TestPost` as
 * `test_post`.
 *
 * @param key - The model's service key.
 * @returns The entity name.
 */
export const formatEntityName = (key: string): string =>
  camelToSnakeCase(key).toLowerCase()
