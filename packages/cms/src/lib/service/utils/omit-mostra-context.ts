import { MOSTRA_QUERY_CONTEXT_KEY } from "../constants/query-context"
import type { ReadFilters } from "../types/read-arguments"

/**
 * Copies a read's filters without the plugin's part of the Query context. The rest of the context stays,
 * for a host's own override of the method, and `context` goes when nothing else is in it: a generated
 * method copies every key of the filters into the read's `where`.
 *
 * @param filters - The read's filters, with the plugin's part under `context`.
 * @returns The filters without it.
 */
export const omitMostraContext = (filters: ReadFilters): ReadFilters => {
  const { context, ...readFilters } = filters
  const { [MOSTRA_QUERY_CONTEXT_KEY]: _mostra, ...otherContext } =
    context as Record<string, unknown>

  if (Object.keys(otherContext).length) {
    readFilters.context = otherContext
  }

  return readFilters
}
