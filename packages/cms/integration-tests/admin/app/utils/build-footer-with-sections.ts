import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/**
 * Puts the columns of the footer in a section of their own, so a save of one sends no title. It also asks for
 * at least one column.
 *
 * @param footer - The footer's config.
 * @returns The config with two sections.
 */
export const buildFooterWithSections = (
  footer: CollectionConfig
): CollectionConfig => ({
  ...footer,
  admin: {
    ...footer.admin,
    sections: [
      { key: "footer", label: "Footer", fields: ["title"] },
      {
        key: "columns",
        label: "Columns",
        fields: [],
        areas: ["columns"],
      },
    ],
  },
  areas: { columns: { ...footer.areas!.columns, minRows: 1 } },
})
