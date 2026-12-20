import { model } from "@medusajs/framework/utils"
import { TestRecipe } from "./test-recipe"

export const TestTag = model
  .define("test_tag", {
    id: model.id({ prefix: "ttag" }).primaryKey(),
    name: model.text().searchable(),
    slug: model.text().nullable(),
    description: model.text().nullable(),
    mostra_status: model.enum(["draft", "published"]).default("draft"),
    mostra_published_at: model.dateTime().nullable(),
    mostra_created_by: model.text().nullable(),
    mostra_updated_by: model.text().nullable(),
    recipes: model.manyToMany(() => TestRecipe, { mappedBy: "tags" }),
  })
  .indexes([
    {
      name: "IDX_test_tag_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
