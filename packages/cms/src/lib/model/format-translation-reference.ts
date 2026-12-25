import { toSnakeCase } from "@medusajs/framework/utils"

/**
 * Names a model as Medusa's Translation module names it in its settings and in the `reference` of each
 * translation: its DML name in snake_case, as Medusa derives it on start. A wrong name would make Medusa
 * leave out every translation of the model.
 *
 * @param key - The model's DML name, its service key, such as `TestPost`.
 * @returns The reference, such as `test_post`.
 */
export const formatTranslationReference = (key: string): string =>
  toSnakeCase(key)
