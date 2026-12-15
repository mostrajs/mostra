import { z } from "@medusajs/framework/zod"
import type { CollectionConfig } from "../../../src/lib/config/types/collection"
import type { Config } from "../../../src/lib/config/types/config"
import { buildTestConfig } from "../../modules/test-content/cms-config"

/** The recipe's fields outside its first tab. */
const OTHER_TABS_FIELDS = ["notes", "servings", "status"]

/**
 * Lays the recipe's first section out in three tabs: **Basics**, **Notes** with a required field, and
 * **Kitchen**, a validation scope of its own with an optional field and a required select.
 *
 * @param recipe - The recipe's config.
 * @returns The config with the tabs.
 */
const buildRecipeWithTabs = (recipe: CollectionConfig): CollectionConfig => {
  const [section, ...sections] = recipe.admin!.sections!

  return {
    ...recipe,
    admin: {
      ...recipe.admin,
      sections: [
        {
          ...section,
          fields: [
            {
              type: "tabs",
              tabs: [
                {
                  label: "Basics",
                  fields: (section.fields as string[]).filter(
                    (name) => !OTHER_TABS_FIELDS.includes(name)
                  ),
                },
                { label: "Notes", fields: ["notes"] },
                {
                  label: "Kitchen",
                  validationScope: true,
                  fields: ["servings", "status"],
                },
              ],
            },
          ],
        },
        ...sections,
      ],
    },
    fields: {
      ...recipe.fields,
      servings: { type: "number", label: "Servings" },
      status: {
        type: "select",
        label: "Kitchen status",
        options: [
          { value: "tested", label: "Tested" },
          { value: "draft", label: "First try" },
        ],
        admin: { clearable: true },
        serverValidation: z.string(),
      },
    },
  }
}

/**
 * Puts the questions of the FAQ in a section of their own, so a save of one sends no title, and asks for
 * at least one question.
 *
 * @param faq - The FAQ's config.
 * @returns The config with two sections.
 */
const buildFaqWithSections = (faq: CollectionConfig): CollectionConfig => ({
  ...faq,
  admin: {
    ...faq.admin,
    sections: [
      { key: "faq", label: "FAQ", fields: ["title"] },
      {
        key: "questions",
        label: "Questions",
        fields: [],
        areas: ["questions"],
      },
    ],
  },
  areas: { questions: { ...faq.areas!.questions, minRows: 1 } },
})

/**
 * Builds the config the browser tests of the Admin run on: the one of the unit and the HTTP tests, with
 * the forms those tests do not need.
 *
 * @returns The config.
 */
export const buildAdminConfig = (): Config => {
  const config = buildTestConfig()

  return {
    ...config,
    collections: config.collections.map((collection) => {
      if (collection.slug === "recipe") {
        return buildRecipeWithTabs(collection)
      }

      return collection.slug === "faq"
        ? buildFaqWithSections(collection)
        : collection
    }),
  }
}
