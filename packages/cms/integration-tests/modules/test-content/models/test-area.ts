import { model } from "@medusajs/framework/utils"
import { areaColumns } from "../../../../src/lib/area/model/area-columns"
import { TestAccordionItem } from "./test-accordion-item"
import { TestCard } from "./test-card"
import { TestCardGrid } from "./test-card-grid"
import { TestFooter } from "./test-footer"
import { TestHero } from "./test-hero"
import { TestImageText } from "./test-image-text"
import { TestPage } from "./test-page"
import { TestPost } from "./test-post"
import { TestProductPage } from "./test-product-page"
import { TestProductSettings } from "./test-product-settings"
import { TestText } from "./test-text"

export const TestArea = model
  .define("test_area", {
    id: model.id({ prefix: "tarea" }).primaryKey(),
    ...areaColumns(),
    // Every collection's areas share the model, each row owned by one of them.
    post: model
      .belongsTo(() => TestPost, { mappedBy: "mostra_areas" })
      .nullable(),
    footer: model
      .belongsTo(() => TestFooter, { mappedBy: "mostra_areas" })
      .nullable(),
    page: model
      .belongsTo(() => TestPage, { mappedBy: "mostra_areas" })
      .nullable(),
    product_page: model
      .belongsTo(() => TestProductPage, { mappedBy: "mostra_areas" })
      .nullable(),
    product_settings: model
      .belongsTo(() => TestProductSettings, { mappedBy: "mostra_areas" })
      .nullable(),
    card_grids: model.hasMany(() => TestCardGrid, { mappedBy: "mostra_area" }),
    image_texts: model.hasMany(() => TestImageText, {
      mappedBy: "mostra_area",
    }),
    cards: model.hasMany(() => TestCard, { mappedBy: "mostra_area" }),
    heroes: model.hasMany(() => TestHero, { mappedBy: "mostra_area" }),
    texts: model.hasMany(() => TestText, { mappedBy: "mostra_area" }),
    accordion_items: model.hasMany(() => TestAccordionItem, {
      mappedBy: "mostra_area",
    }),
  })
  .cascades({
    delete: [
      "card_grids",
      "image_texts",
      "cards",
      "heroes",
      "texts",
      "accordion_items",
    ],
  })
  .checks([
    {
      name: "CHK_owner",
      expression:
        "num_nonnulls(post_id, footer_id, page_id, product_page_id, product_settings_id) = 1",
    },
  ])
  .indexes([
    {
      name: "IDX_test_area_post_id_name_unique",
      on: ["post_id", "mostra_name"],
      unique: true,
      where:
        "post_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_area_footer_id_name_unique",
      on: ["footer_id", "mostra_name"],
      unique: true,
      where:
        "footer_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_area_page_id_name_unique",
      on: ["page_id", "mostra_name"],
      unique: true,
      where:
        "page_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_area_product_page_id_name_unique",
      on: ["product_page_id", "mostra_name"],
      unique: true,
      where:
        "product_page_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_area_product_settings_id_name_unique",
      on: ["product_settings_id", "mostra_name"],
      unique: true,
      where:
        "product_settings_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_test_area_parent_id_name_unique",
      on: ["mostra_parent_id", "mostra_name"],
      unique: true,
      where: "mostra_parent_id IS NOT NULL AND deleted_at IS NULL",
    },
  ])
