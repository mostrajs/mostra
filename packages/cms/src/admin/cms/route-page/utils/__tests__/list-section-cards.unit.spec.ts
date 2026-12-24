import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../../lib/registry/definition/prepare-registry"
import { listSectionCards } from "../list-section-cards"
import type { LayoutSectionConfig } from "../../../../../lib/config/admin-shared/types/layout"
import { ColumnPosition } from "../../../../../shared/layout/constants/column-position"
import { EditMode } from "../../../../../lib/config/admin-shared/constants/edit-mode"

/**
 * Prepares the test singleton with the given sections, as the Admin receives it.
 *
 * @param sections - The sections of its form.
 * @param edit - The mode of the sections that name none, `"drawer"` when left out.
 * @returns The collection.
 */
const buildSiteSettings = (
  sections: LayoutSectionConfig[],
  edit?: EditMode
): ClientCollection => {
  const config = buildTestConfig()
  const siteSettings = config.collections.find(
    ({ slug }) => slug === "site_settings"
  )!
  // The default routes, so the links stay in reach without the site settings' table section.
  delete config.admin!.routes
  siteSettings.admin = { sections, edit }

  return prepareRegistry(config).collections
    .site_settings as unknown as ClientCollection
}

/**
 * Reduces cards to what a test compares: each key, label and field names.
 *
 * @param cards - The cards.
 * @returns The cards' keys, labels and field names.
 */
const describeCards = (cards: ReturnType<typeof listSectionCards>["main"]) =>
  cards.map(({ key, label, fields }) => ({
    key,
    label,
    fields: fields.map(({ name }) => name),
  }))

describe("listSectionCards", () => {
  it("keys each section's card by its key and places it in its column", () => {
    const { main, side } = listSectionCards(
      buildSiteSettings([
        {
          key: "announcement",
          label: "Announcement",
          fields: ["announcement"],
          position: ColumnPosition.SIDE,
        },
        {
          key: "title",
          label: "Title",
          description: "The heading",
          fields: ["title", "featured_post_id"],
        },
      ])
    )

    expect(describeCards(main)).toEqual([
      { key: "title", label: "Title", fields: ["title", "featured_post_id"] },
    ])
    expect(main[0].description).toBe("The heading")
    expect(describeCards(side)).toEqual([
      { key: "announcement", label: "Announcement", fields: ["announcement"] },
    ])
  })

  it("draws no card beyond the sections, a singleton's fields all in them", () => {
    const { main, side } = listSectionCards(
      buildSiteSettings([
        {
          key: "main",
          label: "Site settings",
          fields: ["title", "announcement", "featured_post_id"],
        },
      ])
    )

    expect([...main, ...side].map(({ key }) => key)).toEqual(["main"])
  })

  it("tells each card whether its section opens in a drawer, on its own page or on the shared one", () => {
    const { main } = listSectionCards(
      buildSiteSettings(
        [
          {
            key: "title",
            label: "Title",
            fields: ["title"],
            edit: EditMode.DRAWER,
          },
          {
            key: "announcement",
            label: "Announcement",
            fields: ["announcement"],
            edit: EditMode.PAGE,
          },
          { key: "post", label: "Post", fields: ["featured_post_id"] },
        ],
        EditMode.PAGE
      )
    )

    expect(
      main.map(({ key, edit, sharesPage }) => ({ key, edit, sharesPage }))
    ).toEqual([
      { key: "title", edit: EditMode.DRAWER, sharesPage: false },
      { key: "announcement", edit: EditMode.PAGE, sharesPage: false },
      { key: "post", edit: EditMode.PAGE, sharesPage: true },
    ])
  })

  it("gives a section its areas, and a section of areas alone its card", () => {
    const config = buildTestConfig()
    const footer = config.collections.find(({ slug }) => slug === "footer")!
    footer.admin!.sections = [
      { key: "footer", label: "Footer", fields: ["title"] },
      {
        key: "columns",
        label: "Columns",
        fields: [],
        areas: ["columns"],
      },
    ]

    const { main } = listSectionCards(
      prepareRegistry(config).collections.footer as unknown as ClientCollection
    )

    expect(
      main.map(({ key, fields, areas }) => ({
        key,
        fields: fields.map(({ name }) => name),
        areas: areas.map(({ name }) => name),
      }))
    ).toEqual([
      { key: "footer", fields: ["title"], areas: [] },
      { key: "columns", fields: [], areas: ["columns"] },
    ])
  })
})
