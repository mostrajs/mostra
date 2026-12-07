import { model } from "@medusajs/framework/utils"
import { TestSection } from "./test-section"

export const TestCallout = model
  .define("test_callout", {
    id: model.id({ prefix: "tcall" }).primaryKey(),
    body: model.text().nullable(),
    image: model.text().nullable(),
    metadata: model.json().nullable(),
    mostra_area: model.belongsTo(() => TestSection, { mappedBy: "callouts" }),
    mostra_rank: model.number().default(0),
  })
  .indexes([
    {
      name: "IDX_test_callout_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
