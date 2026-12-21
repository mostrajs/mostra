import { model } from "@medusajs/framework/utils"

export const TestMenuLink = model.define("test_menu_link", {
  id: model.id({ prefix: "tmlink" }).primaryKey(),
  label: model.text().searchable().nullable(),
  url: model.text().nullable(),
  mostra_status: model.enum(["draft", "published"]).default("draft"),
  mostra_published_at: model.dateTime().nullable(),
  mostra_created_by: model.text().nullable(),
  mostra_updated_by: model.text().nullable(),
})
