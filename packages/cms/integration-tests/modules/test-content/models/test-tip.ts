import { model } from "@medusajs/framework/utils"
import { TestSection } from "./test-section"

export const TestTip = model
  .define("test_tip", {
    id: model.id({ prefix: "ttip" }).primaryKey(),
    text: model.text().nullable(),
    // The project's own field, beside the plugin's `mostra_block_type`.
    block_type: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestSection, { mappedBy: "tips" }),
    mostra_rank: model.number().default(0),
  })
  .indexes([
    {
      name: "IDX_test_tip_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
