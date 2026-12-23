import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"
import { ColumnPosition } from "../../../../src/lib"

/**
 * Edits each field of the site settings in a section of its own, each in its own way. The title is in a
 * drawer, the announcement on a page of its own, and the featured post on the page of the singleton.
 *
 * @param siteSettings - The site settings' config.
 * @returns The config with three sections.
 */
export const buildSiteSettingsWithEdits = (
  siteSettings: CollectionConfig
): CollectionConfig => ({
  ...siteSettings,
  admin: {
    ...siteSettings.admin,
    edit: "page",
    sections: [
      {
        key: "main",
        label: "Site settings",
        fields: ["title"],
        edit: "drawer",
      },
      {
        key: "announcement",
        label: "Announcement",
        fields: ["announcement"],
        position: ColumnPosition.SIDE,
        edit: "page",
      },
      { key: "post", label: "Post", fields: ["featured_post_id"] },
    ],
  },
})
