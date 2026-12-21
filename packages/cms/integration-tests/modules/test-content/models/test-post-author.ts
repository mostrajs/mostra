import { model } from "@medusajs/framework/utils"
import { TestPost } from "./test-post"

export const TestPostAuthor = model.define("test_post_author", {
  id: model.id({ prefix: "tpauth" }).primaryKey(),
  name: model.text().searchable().nullable(),
  role: model.text().nullable(),
  bio: model.text().nullable(),
  posts: model.hasMany(() => TestPost, { mappedBy: "author" }),
  mostra_status: model.enum(["draft", "published"]).default("draft"),
  mostra_published_at: model.dateTime().nullable(),
  mostra_created_by: model.text().nullable(),
  mostra_updated_by: model.text().nullable(),
})
