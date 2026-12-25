import type {
  ReadArguments,
  ReadConfig,
  ReadFilters,
} from "./types/read-arguments"
import { buildPopulateWhere } from "./utils/build-populate-where"
import { findMostraContext } from "./utils/find-mostra-context"
import { omitMostraContext } from "./utils/omit-mostra-context"

/**
 * Prepares what a generated `list` or `listAndCount` method is called with: the plugin's part of the Query
 * context taken out of the filters, and its conditions on the related rows added to
 * `config.options.populateWhere`, which Medusa hands to MikroORM. A read without that part keeps its
 * arguments as they are.
 *
 * @param filters - The read's filters, Query's context under `context`.
 * @param config - The read's config.
 * @returns The arguments.
 */
export const prepareReadArguments = (
  filters: ReadFilters = {},
  config: ReadConfig = {}
): ReadArguments => {
  const mostraContext = findMostraContext(filters)

  if (!mostraContext) {
    return { filters, config }
  }

  return {
    filters: omitMostraContext(filters),
    config: buildPopulateWhere(config, mostraContext.populateWhere),
  }
}
