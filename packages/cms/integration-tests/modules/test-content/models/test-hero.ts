import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../../../../src/lib/block/block-columns"
import { TestArea } from "./test-area"

export const TestHero = model
  .define("test_hero", {
    id: model.id({ prefix: "thero" }).primaryKey(),
    title: model.text().nullable(),
    subtitle: model.text().nullable(),
    image: model.text().nullable(),
    cta_label: model.text().nullable(),
    cta_href: model.text().nullable(),
    mostra_area: model.belongsTo(() => TestArea, { mappedBy: "heroes" }),
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_test_hero_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
