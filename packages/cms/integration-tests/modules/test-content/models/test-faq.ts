import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestSection } from "./test-section"

export const TestFaq = model
  .define("test_faq", {
    id: model.id({ prefix: "tfaq" }).primaryKey(),
    // Not nullable, so every save needs it, the first one included.
    title: model.text(),
    mostra_areas: model.hasMany(() => TestSection, { mappedBy: "faq" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
