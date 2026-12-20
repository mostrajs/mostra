import { isPlainObject } from "../../../shared/object/is-plain-object"
import { MOSTRA_QUERY_CONTEXT_KEY } from "../constants/query-context"
import type { MostraQueryContext } from "../types/query-context"
import type { ReadFilters } from "../types/read-arguments"

/**
 * Finds the plugin's part of the Query context a read's filters hold, which Query puts under `context`.
 *
 * @param filters - The read's filters.
 * @returns The plugin's part, or `undefined` when the read has none.
 */
export const findMostraContext = (
  filters: ReadFilters
): MostraQueryContext | undefined => {
  const context = filters.context

  if (!isPlainObject(context)) {
    return undefined
  }

  return context[MOSTRA_QUERY_CONTEXT_KEY] as MostraQueryContext | undefined
}
