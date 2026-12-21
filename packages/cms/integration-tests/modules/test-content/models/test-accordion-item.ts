import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../../../../src/lib/block/block-columns"
import { TestArea } from "./test-area"

export const TestAccordionItem = model
  .define("test_accordion_item", {
    id: model.id({ prefix: "taccit" }).primaryKey(),
    title: model.text().nullable(),
    body: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestArea, {
      mappedBy: "accordion_items",
    }),
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_test_accordion_item_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
