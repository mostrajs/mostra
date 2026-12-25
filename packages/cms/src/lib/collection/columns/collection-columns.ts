import { model } from "@medusajs/framework/utils"
import { DocumentStatus } from "../admin-shared/constants/document-status"

/**
 * Gives the columns the plugin writes on every document, for a collection's model to spread beside its
 * own: `mostra_status`, `mostra_published_at`, `mostra_created_by` and `mostra_updated_by`. The model's id,
 * relations, cascades and indexes stay its own. The name breaks the verb rule on purpose: it stands where a
 * model takes columns.
 *
 * Each call makes new columns, as `.index()` changes a column in place and would reach every model sharing
 * it.
 *
 * @returns The columns.
 * @example
 * model.define("content_page", {
 *   id: model.id({ prefix: "cntpage" }).primaryKey(),
 *   title: model.text().nullable(),
 *   ...collectionColumns(),
 * })
 */
export const collectionColumns = () => ({
  mostra_status: model.enum(DocumentStatus).default(DocumentStatus.DRAFT),
  mostra_published_at: model.dateTime().nullable(),
  mostra_created_by: model.text().nullable(),
  mostra_updated_by: model.text().nullable(),
})
