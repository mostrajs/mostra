import { parseEntityName } from "@medusajs/framework/utils"
import { buildConfigError } from "../../config/build-config-error"
import { RESERVED_PREFIX } from "../../config/constants/reserved-prefix"
import type { Config } from "../../config/types/config"
import { listModels } from "./utils/list-models"

/**
 * Checks that no registered model has a table whose name starts with the prefix of Mostra's packages.
 *
 * It reads the table's name as Medusa writes it to the database: in snake_case, without its schema.
 *
 * @param config - The project's CMS config.
 * @throws At the first model with such a table.
 */
export const validateTableNames = (config: Config): void => {
  for (const { path, model } of listModels(config)) {
    const { modelName, tableNameWithoutSchema: table } = parseEntityName(model)

    if (table.startsWith(RESERVED_PREFIX)) {
      throw buildConfigError(
        `${path}: the table "${table}" of ${modelName} starts with "${RESERVED_PREFIX}", a prefix that belongs to Mostra. Give the table a name of your own`
      )
    }
  }
}
