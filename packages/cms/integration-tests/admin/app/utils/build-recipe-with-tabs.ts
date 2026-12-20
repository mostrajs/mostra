import { z } from "@medusajs/framework/zod"
import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/** The recipe's fields outside its first tab. */
const OTHER_TABS_FIELDS = ["notes", "servings", "difficulty", "status"]

/**
 * Lays the recipe's first section out in three tabs. **Basics** is a plain tab, and **Notes** has a required
 * field. **Kitchen** is a validation scope of its own with an optional field, a select with a default and a
 * required select. Its cover is a combobox, in the section beside them, and its labels are one of several
 * values.
 *
 * @param recipe - The recipe's config.
 * @returns The config with the tabs.
 */
export const buildRecipeWithTabs = (
  recipe: CollectionConfig
): CollectionConfig => {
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
                  fields: ["servings", "difficulty", "status"],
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
      // The test models have no column for a combobox, so these take two that no scenario uses.
      cover: {
        type: "combobox",
        label: "Serving dish",
        options: [
          { value: "bowl", label: "Bowl" },
          { value: "plate", label: "Plate" },
        ],
      },
      labels: {
        type: "combobox",
        label: "Taste",
        multiple: true,
        options: [
          { value: "spicy", label: "Spicy" },
          { value: "sour", label: "Sour" },
        ],
      },
    },
  }
}
