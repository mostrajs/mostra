import { z } from "@medusajs/framework/zod"
import type { CollectionConfig } from "../../../src/lib/config/types/collection"
import type { Config } from "../../../src/lib/config/types/config"
import { buildTestConfig } from "../../modules/test-content/cms-config"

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

/**
 * Puts the questions of the FAQ in a section of their own, so a save of one sends no title. It also asks for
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
 * Edits each field of the settings in a section of its own, each in its own way. The title is in a drawer,
 * the note on a page of its own, and the recipe on the page of the singleton.
 *
 * @param settings - The settings' config.
 * @returns The config with three sections.
 */
const buildSettingsWithEdits = (
  settings: CollectionConfig
): CollectionConfig => ({
  ...settings,
  admin: {
    ...settings.admin,
    edit: "page",
    sections: [
      { key: "main", label: "Settings", fields: ["title"], edit: "drawer" },
      {
        key: "note",
        label: "Note",
        fields: ["featured_note"],
        position: "side",
        edit: "page",
      },
      { key: "recipe", label: "Recipe", fields: ["featured_recipe_id"] },
    ],
  },
})

/**
 * Puts the tag's slug and its required description in a group that is a validation scope of its own.
 *
 * @param tag - The tag's config.
 * @returns The config with the group.
 */
const buildTagWithGroup = (tag: CollectionConfig): CollectionConfig => ({
  ...tag,
  admin: {
    ...tag.admin,
    sections: [
      { key: "tag", label: "Tag", fields: ["name"] },
      {
        key: "details",
        label: "Details",
        fields: [
          {
            type: "group",
            label: "Listing",
            validationScope: true,
            fields: ["slug", "description"],
          },
        ],
      },
    ],
  },
})

/** What changes in the config of a collection, by its slug. */
const CHANGES: Record<
  string,
  (collection: CollectionConfig) => CollectionConfig
> = {
  recipe: buildRecipeWithTabs,
  faq: buildFaqWithSections,
  settings: buildSettingsWithEdits,
  tag: buildTagWithGroup,
}

/**
 * Builds the config the browser tests of the Admin run on. It is the one of the unit and the HTTP tests, with
 * the forms those tests do not need.
 *
 * @returns The config.
 */
export const buildAdminConfig = (): Config => {
  const config = buildTestConfig()

  return {
    ...config,
    collections: config.collections.map(
      (collection) => CHANGES[collection.slug]?.(collection) ?? collection
    ),
  }
}
