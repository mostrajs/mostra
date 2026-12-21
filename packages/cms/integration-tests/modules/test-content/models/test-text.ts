import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../../../../src/lib/block/block-columns"
import { TestArea } from "./test-area"

export const TestText = model
  .define("test_text", {
    id: model.id({ prefix: "ttext" }).primaryKey(),
    title: model.text().nullable(),
    body: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestArea, { mappedBy: "texts" }),
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_test_text_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
