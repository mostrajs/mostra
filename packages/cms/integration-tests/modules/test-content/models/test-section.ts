import { model } from "@medusajs/framework/utils"
import { areaColumns } from "../../../../src/lib/area/model/area-columns"
import { TestCallout } from "./test-callout"
import { TestFaq } from "./test-faq"
import { TestRecipe } from "./test-recipe"
import { TestStep } from "./test-step"
import { TestTip } from "./test-tip"

export const TestSection = model
  .define("test_section", {
    id: model.id({ prefix: "tsec" }).primaryKey(),
    ...areaColumns(),
    recipe: model
      .belongsTo(() => TestRecipe, { mappedBy: "mostra_areas" })
      .nullable(),
    // The singleton's areas share the model with the recipe's, each row owned by one of them.
    faq: model
      .belongsTo(() => TestFaq, { mappedBy: "mostra_areas" })
      .nullable(),
    steps: model.hasMany(() => TestStep, { mappedBy: "mostra_area" }),
    callouts: model.hasMany(() => TestCallout, { mappedBy: "mostra_area" }),
    tips: model.hasMany(() => TestTip, { mappedBy: "mostra_area" }),
  })
  .cascades({ delete: ["steps", "callouts", "tips"] })
  .checks([
    { name: "CHK_owner", expression: "num_nonnulls(recipe_id, faq_id) = 1" },
  ])
  .indexes([
    {
      name: "IDX_test_section_recipe_id_name_unique",
      on: ["recipe_id", "mostra_name"],
      unique: true,
      where:
        "recipe_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_section_faq_id_name_unique",
      on: ["faq_id", "mostra_name"],
      unique: true,
      where:
        "faq_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_section_parent_id_name_unique",
      on: ["mostra_parent_id", "mostra_name"],
      unique: true,
      where: "mostra_parent_id IS NOT NULL AND deleted_at IS NULL",
    },
  ])
