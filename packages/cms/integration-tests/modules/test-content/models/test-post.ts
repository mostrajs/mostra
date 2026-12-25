import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestArea } from "./test-area"
import { TestPostAuthor } from "./test-post-author"
import { TestPostTag } from "./test-post-tag"
import { TestSiteSettings } from "./test-site-settings"

export const TestPost = model
  .define("test_post", {
    id: model.id({ prefix: "tpost" }).primaryKey(),
    title: model.text().searchable().translatable().nullable(),
    slug: model.text().nullable(),
    reading_time: model.number().nullable(),
    featured: model.boolean().default(false),
    published_on: model.dateTime().nullable(),
    layout: model.enum(["standard", "wide"]).default("standard"),
    // The project's own field, beside the plugin's `mostra_status`.
    status: model.text().nullable(),
    keywords: model.array().nullable(),
    cover: model.text().nullable(),
    gallery: model.array().nullable(),
    notes: model.text(),
    body: model.text().nullable(),
    excerpt: model.text().nullable(),
    product_ids: model.array().nullable(),
    // The columns of the Admin's own comboboxes, which the shared config lists no field for.
    topic: model.text().nullable(),
    audiences: model.array().nullable(),
    extra: model.json().nullable(),
    metadata: model.json().nullable(),
    mostra_areas: model.hasMany(() => TestArea, { mappedBy: "post" }),
    // A post pointing at another, or at itself; neither side cascades, so a delete keeps the other.
    related_post: model
      .belongsTo(() => TestPost, { mappedBy: "related_by" })
      .nullable(),
    related_by: model.hasMany(() => TestPost, { mappedBy: "related_post" }),
    featured_in: model.hasMany(() => TestSiteSettings, {
      mappedBy: "featured_post",
    }),
    author: model
      .belongsTo(() => TestPostAuthor, { mappedBy: "posts" })
      .nullable(),
    // A post's tags, through a pivot table; its field is `tag_ids`.
    tags: model.manyToMany(() => TestPostTag, { mappedBy: "posts" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
  .indexes([
    {
      name: "IDX_test_post_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
