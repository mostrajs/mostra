import { QueryContext } from "@medusajs/framework/utils"
import { MOSTRA_QUERY_CONTEXT_KEY } from "../../service/constants/query-context"
import type { PopulateWhere } from "../../service/types/query-context"
import type { StoreSelection } from "../types/store-selection"

/**
 * Builds the Query context of a store read whose selection names a relation to a registered collection,
 * such as `tags.name`: for each such relation, the condition that keeps its loaded documents to the
 * published ones, which a host's module service that extends `MostraService` adds to the read's
 * `populateWhere`. The root documents keep the status the read asks for.
 *
 * @param selection - What the store answers, from `buildStoreSelection`.
 * @returns The context, or `undefined` when the selection names no such relation.
 */
export const buildStoreReadContext = (
  selection: Pick<StoreSelection, "relations">
): Record<string, unknown> | undefined => {
  const relations = Object.keys(selection.relations)

  if (!relations.length) {
    return undefined
  }

  const populateWhere: PopulateWhere = {}

  for (const relation of relations) {
    populateWhere[relation] = { mostra_status: "published" }
  }

  return QueryContext({ [MOSTRA_QUERY_CONTEXT_KEY]: { populateWhere } })
}
