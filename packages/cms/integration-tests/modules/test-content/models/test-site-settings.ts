import { model } from "@medusajs/framework/utils"
import { TestPost } from "./test-post"

export const TestSiteSettings = model.define("test_site_settings", {
  id: model.id({ prefix: "tsset" }).primaryKey(),
  title: model.text().nullable(),
  announcement: model.text().nullable(),
  // A singleton without drafts pointing at a collection with drafts.
  featured_post: model
    .belongsTo(() => TestPost, { mappedBy: "featured_in" })
    .nullable(),
  mostra_status: model.enum(["draft", "published"]).default("draft"),
  mostra_published_at: model.dateTime().nullable(),
  mostra_created_by: model.text().nullable(),
  mostra_updated_by: model.text().nullable(),
})
