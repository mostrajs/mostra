import { model } from "@medusajs/framework/utils"
import { TestPost } from "./test-post"

export const TestPostTag = model
  .define("test_post_tag", {
    id: model.id({ prefix: "tptag" }).primaryKey(),
    name: model.text().searchable().translatable(),
    slug: model.text().nullable(),
    description: model.text().nullable(),
    mostra_status: model.enum(["draft", "published"]).default("draft"),
    mostra_published_at: model.dateTime().nullable(),
    mostra_created_by: model.text().nullable(),
    mostra_updated_by: model.text().nullable(),
    posts: model.manyToMany(() => TestPost, { mappedBy: "tags" }),
  })
  .indexes([
    {
      name: "IDX_test_post_tag_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
