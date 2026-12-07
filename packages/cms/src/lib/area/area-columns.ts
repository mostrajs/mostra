import { model } from "@medusajs/framework/utils"

/**
 * Gives the columns the plugin writes on every area row, for the area model to spread beside its relations:
 * `mostra_name`, the area's name, and `mostra_parent_id`, the block the area sits in. The model's id,
 * relations, cascades, checks and indexes stay its own. The name breaks the verb rule on purpose: it stands
 * where a model takes columns.
 *
 * Each call makes new columns, as `.index()` changes a column in place and would reach every model sharing
 * it.
 *
 * @returns The columns.
 * @example
 * model.define("content_area", {
 *   id: model.id({ prefix: "cntarea" }).primaryKey(),
 *   ...areaColumns(),
 *   page: model.belongsTo(() => ContentPage, { mappedBy: "mostra_areas" }).nullable(),
 *   heroes: model.hasMany(() => ContentHero, { mappedBy: "mostra_area" }),
 * })
 */
export const areaColumns = () => ({
  mostra_name: model.text(),
  mostra_parent_id: model.text().nullable(),
})
