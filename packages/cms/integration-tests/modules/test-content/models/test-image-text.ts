import { model } from "@medusajs/framework/utils"
import { TestArea } from "./test-area"

export const TestImageText = model
  .define("test_image_text", {
    id: model.id({ prefix: "timgtx" }).primaryKey(),
    body: model.text().translatable().nullable(),
    image: model.text().nullable(),
    metadata: model.json().nullable(),
    mostra_area: model.belongsTo(() => TestArea, { mappedBy: "image_texts" }),
    mostra_rank: model.number().default(0),
  })
  .indexes([
    {
      name: "IDX_test_image_text_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
