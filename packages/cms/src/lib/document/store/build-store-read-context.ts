import { QueryContext } from "@medusajs/framework/utils"
import type { RegistryCollection } from "../../collection/types/collection"
import { MOSTRA_QUERY_CONTEXT_KEY } from "../../service/constants/query-context"
import type { PopulateWhere } from "../../service/types/query-context"
import type { StoreSelection } from "../types/store-selection"

/**
 * Builds the Query context of a store read whose selection names a path through a relation to a
 * registered collection, such as `tags.name`: for each such relation, the condition that keeps its loaded
 * documents to the published ones, which a host's module service that extends `MostraService` adds to the
 * read's `populateWhere`. The root documents keep the status the read asks for.
 *
 * @param collection - The read's collection, with its relations to the registered collections.
 * @param selection - What the store answers, from `buildStoreSelection`.
 * @returns The context, or `undefined` when no path goes through such a relation.
 */
export const buildStoreReadContext = (
  collection: Pick<RegistryCollection, "relations">,
  selection: StoreSelection
): Record<string, unknown> | undefined => {
  const populateWhere: PopulateWhere = {}

  for (const path of selection.paths) {
    const [relation] = path.split(".")

    if (Object.prototype.hasOwnProperty.call(collection.relations, relation)) {
      populateWhere[relation] = { mostra_status: "published" }
    }
  }

  if (!Object.keys(populateWhere).length) {
    return undefined
  }

  return QueryContext({ [MOSTRA_QUERY_CONTEXT_KEY]: { populateWhere } })
}
