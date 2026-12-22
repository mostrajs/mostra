import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../../../../src/lib/block/block-columns"
import { TestArea } from "./test-area"

export const TestCardGrid = model
  .define("test_card_grid", {
    id: model.id({ prefix: "tcgrid" }).primaryKey(),
    title: model.text().translatable().nullable(),
    mostra_area: model.belongsTo(() => TestArea, { mappedBy: "card_grids" }),
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_test_card_grid_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
