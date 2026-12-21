import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/**
 * Edits each field of the settings in a section of its own, each in its own way. The title is in a drawer,
 * the note on a page of its own, and the recipe on the page of the singleton.
 *
 * @param settings - The settings' config.
 * @returns The config with three sections.
 */
export const buildSettingsWithEdits = (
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
