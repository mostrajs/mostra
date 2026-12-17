import type { StoreSelection } from "../types/store-selection"
import { pickKeys } from "../utils/pick-keys"
import { isEmptyMetadata } from "./utils/is-empty-metadata"
import { pickAreaBlocks } from "./utils/pick-area-blocks"

/**
 * Turns a published document, read with its areas under their names, into what the store answers: the
 * columns, areas, block types and fields the selection names, and the other paths it hands on, such as a
 * project's own link.
 *
 * It takes the document `buildReadDocument` made, each media field holding its record and each
 * `richtext` field its document. A model's empty `metadata` is `null`. A block keeps its `id` and
 * `mostra_block_type` and, of its fields, only the ones selected, so a field with
 * `store: { hidden: true }` is never answered, and neither is the CMS's own bookkeeping -
 * `mostra_status`, the authorship, a block's place. A block of a type its area no longer allows is left
 * out, its areas with it.
 *
 * @param document - The document as `get-cms-document` or `list-cms-documents` reads it, through
 * `buildReadDocument`.
 * @param selection - What the store answers, from `buildStoreSelection`.
 * @returns The store's document.
 */
export const buildStoreDocument = (
  document: Record<string, unknown>,
  selection: StoreSelection
): Record<string, unknown> => {
  const answer = {
    ...pickKeys(document, [
      ...selection.columns,
      ...selection.paths.map((path) => path.split(".")[0]),
    ]),
    ...Object.fromEntries(
      Object.entries(selection.areas).map(([name, area]) => [
        name,
        pickAreaBlocks(document[name], area),
      ])
    ),
  }

  return "metadata" in answer && isEmptyMetadata(answer.metadata)
    ? { ...answer, metadata: null }
    : answer
}
