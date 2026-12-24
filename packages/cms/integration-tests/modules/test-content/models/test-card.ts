import { model } from "@medusajs/framework/utils"
import { TestArea } from "./test-area"

export const TestCard = model
  .define("test_card", {
    id: model.id({ prefix: "tcard" }).primaryKey(),
    title: model.text().translatable().nullable(),
    // The project's own field, beside the plugin's `mostra_block_type`.
    block_type: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestArea, { mappedBy: "cards" }),
    mostra_rank: model.number().default(0),
  })
  .indexes([
    {
      name: "IDX_test_card_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
