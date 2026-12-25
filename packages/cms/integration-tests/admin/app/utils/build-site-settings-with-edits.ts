import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"
import { ColumnPosition } from "../../../../src/lib"
import { EditMode } from "../../../../src/lib/config/admin-shared/constants/edit-mode"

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
    edit: EditMode.PAGE,
    sections: [
      {
        key: "main",
        label: "Site settings",
        fields: ["title"],
        edit: EditMode.DRAWER,
      },
      {
        key: "announcement",
        label: "Announcement",
        fields: ["announcement"],
        position: ColumnPosition.SIDE,
        edit: EditMode.PAGE,
      },
      { key: "post", label: "Post", fields: ["featured_post_id"] },
    ],
  },
})
