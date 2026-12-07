import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../../../../src/lib/block/block-columns"
import { TestSection } from "./test-section"

export const TestStep = model
  .define("test_step", {
    id: model.id({ prefix: "tstep" }).primaryKey(),
    heading: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestSection, { mappedBy: "steps" }),
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_test_step_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
