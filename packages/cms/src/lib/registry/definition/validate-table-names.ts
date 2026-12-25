import { parseEntityName } from "@medusajs/framework/utils"
import {
  buildConfigError,
  RESERVED_NAME_PREFIX,
  type Config,
} from "../../config"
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
    const { modelName, tableNameWithoutSchema: tableName } =
      parseEntityName(model)

    if (tableName.startsWith(RESERVED_NAME_PREFIX)) {
      throw buildConfigError(
        `${path}: the table "${tableName}" of ${modelName} starts with "${RESERVED_NAME_PREFIX}", a prefix that belongs to Mostra. Give the table a name of your own`
      )
    }
  }
}
