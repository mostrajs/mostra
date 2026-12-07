import { model } from "@medusajs/framework/utils"

/**
 * Gives the column the plugin writes on every block, for a block type's model to spread beside its own:
 * `mostra_rank`, the block's position in its area. The model's id and its `mostra_area` relation stay its
 * own. The name breaks the verb rule on purpose: it stands where a model takes columns.
 *
 * Each call makes a new column, as `.index()` changes a column in place and would reach every model sharing
 * it.
 *
 * @returns The column.
 * @example
 * model.define("content_hero", {
 *   id: model.id({ prefix: "cnthero" }).primaryKey(),
 *   title: model.text().nullable(),
 *   mostra_area: model.belongsTo(() => ContentArea, { mappedBy: "heroes" }),
 *   ...blockColumns(),
 * })
 */
export const blockColumns = () => ({
  mostra_rank: model.number().default(0),
})
