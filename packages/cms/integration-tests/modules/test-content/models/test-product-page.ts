import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestArea } from "./test-area"

export const TestProductPage = model
  .define("test_product_page", {
    id: model.id({ prefix: "tprodp" }).primaryKey(),
    product_id: model.text().nullable(),
    origin: model.text().nullable(),
    weight: model.number().nullable(),
    finish: model.text().nullable(),
    materials: model.array().nullable(),
    durability: model.number().nullable(),
    comfort: model.number().nullable(),
    mostra_areas: model.hasMany(() => TestArea, { mappedBy: "product_page" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
