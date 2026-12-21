import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestArea } from "./test-area"

export const TestFooter = model
  .define("test_footer", {
    id: model.id({ prefix: "tfoot" }).primaryKey(),
    // Not nullable, so every save needs it, the first one included.
    title: model.text(),
    mostra_areas: model.hasMany(() => TestArea, { mappedBy: "footer" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
