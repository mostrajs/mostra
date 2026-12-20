import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "../../../../src/lib/collection/columns/collection-columns"
import { TestSection } from "./test-section"
import { TestSettings } from "./test-settings"
import { TestTag } from "./test-tag"

export const TestRecipe = model
  .define("test_recipe", {
    id: model.id({ prefix: "trec" }).primaryKey(),
    title: model.text().searchable().nullable(),
    slug: model.text().nullable(),
    servings: model.number().nullable(),
    vegan: model.boolean().default(false),
    cooked_at: model.dateTime().nullable(),
    difficulty: model.enum(["easy", "hard"]).default("easy"),
    // The project's own field, beside the plugin's `mostra_status`.
    status: model.text().nullable(),
    labels: model.array().nullable(),
    cover: model.text().nullable(),
    gallery: model.array().nullable(),
    notes: model.text(),
    summary: model.text().nullable(),
    extra: model.json().nullable(),
    metadata: model.json().nullable(),
    mostra_areas: model.hasMany(() => TestSection, { mappedBy: "recipe" }),
    // A recipe pointing at another, or at itself; neither side cascades, so a delete keeps the other.
    related_recipe: model
      .belongsTo(() => TestRecipe, { mappedBy: "related_by" })
      .nullable(),
    related_by: model.hasMany(() => TestRecipe, {
      mappedBy: "related_recipe",
    }),
    featured_in: model.hasMany(() => TestSettings, {
      mappedBy: "featured_recipe",
    }),
    // A recipe's tags, through a pivot table; its field is `tag_ids`.
    tags: model.manyToMany(() => TestTag, { mappedBy: "recipes" }),
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
  .indexes([
    {
      name: "IDX_test_recipe_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
