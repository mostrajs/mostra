import type { LoaderOptions } from "@medusajs/framework/types"
import { validateTableNames } from "../../../lib/registry/definition/validate-table-names"
import type { CmsModuleOptions } from "../types/module-options"

/**
 * Stops Medusa's start when a model of the config has a table under the prefix of Mostra's packages.
 * Medusa runs no loader for the migrations themselves.
 *
 * @param loader - What Medusa gives a module's loader.
 * @param loader.options - The plugin options.
 * @throws At the first model with such a table.
 */
export const validateConfigTables = async ({
  options,
}: LoaderOptions<CmsModuleOptions>): Promise<void> => {
  if (options?.config) {
    validateTableNames(options.config)
  }
}
