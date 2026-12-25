import type { StoreSelection } from "../types/store-selection"
import { mapRelatedDocuments } from "../relations/map-related-documents"
import { pickAreaBlocks } from "./utils/pick-area-blocks"
import { pickStoreColumns } from "./utils/pick-store-columns"

/**
 * Picks each relation the selection names, with the columns selected of each related document.
 *
 * @param document - The read document, its related documents read as well.
 * @param relations - The selection's relations.
 * @returns The relations by name: a document or `null` for a `belongsTo`, a list for the others.
 */
const pickRelations = (
  document: Record<string, unknown>,
  relations: StoreSelection["relations"]
): Record<string, unknown> => {
  const pickedRelations: Record<string, unknown> = {}

  for (const [relation, columns] of Object.entries(relations)) {
    if (relation in document) {
      pickedRelations[relation] = mapRelatedDocuments(
        document[relation],
        (related) => pickStoreColumns(related, columns)
      )
    }
  }

  return pickedRelations
}

/**
 * Turns a published document, read with its areas under their names, into what the store answers: the
 * columns, areas, block types and fields the selection names, each relation it names with the columns
 * selected of its documents, and the other paths it answers as they are, such as a project's own link.
 *
 * It takes the document `buildReadDocument` made, where each media field has its record and each `richtext`
 * field its document, a related document's included. A model's empty `metadata` is `null`. A block keeps its
 * `id` and `mostra_block_type` and, of its fields, only the ones selected, so a field with
 * `store: { hidden: true }` is never answered. Neither are the CMS's own columns, such as `mostra_status`,
 * the authorship and a block's place. A block of a type its area no longer allows is left out, its areas
 * with it.
 *
 * @param document - The document `buildReadDocument` made, with its areas under their names.
 * @param selection - What the store answers, from `buildStoreSelection`.
 * @returns The store's document.
 */
export const buildStoreDocument = (
  document: Record<string, unknown>,
  selection: StoreSelection
): Record<string, unknown> => {
  const pathKeys = selection.paths.map((path) => path.split(".")[0])
  const pickedColumns = pickStoreColumns(document, [
    ...selection.columns,
    ...pathKeys,
  ])
  const areas = Object.fromEntries(
    Object.entries(selection.areas).map(([name, area]) => [
      name,
      pickAreaBlocks(document[name], area),
    ])
  )
  const relations = pickRelations(document, selection.relations)

  return { ...pickedColumns, ...areas, ...relations }
}
