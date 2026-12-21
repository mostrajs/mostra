import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestArea } from "./test-area"

export const TestProductSettings = model
  .define("test_product_settings", {
    id: model.id({ prefix: "tprods" }).primaryKey(),
    shipping_returns: model.text().nullable(),
    mostra_areas: model.hasMany(() => TestArea, {
      mappedBy: "product_settings",
    }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
