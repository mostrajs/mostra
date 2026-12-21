import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestArea } from "./test-area"

export const TestPage = model
  .define("test_page", {
    id: model.id({ prefix: "tpage" }).primaryKey(),
    title: model.text().searchable().nullable(),
    slug: model.text().nullable(),
    seo_title: model.text().nullable(),
    seo_description: model.text().nullable(),
    og_image: model.text().nullable(),
    mostra_areas: model.hasMany(() => TestArea, { mappedBy: "page" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
  .indexes([
    {
      name: "IDX_test_page_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
