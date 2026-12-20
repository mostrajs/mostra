import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../../lib/registry/definition/prepare-registry"
import { listSectionCards } from "../list-section-cards"
import type { LayoutSectionConfig } from "../../../../../lib/config/admin-shared/types/layout"

/**
 * Prepares the test singleton with the given sections, as the Admin receives it.
 *
 * @param sections - The sections of its form.
 * @param edit - The mode of the sections that name none, `"drawer"` when left out.
 * @returns The collection.
 */
const buildSettings = (
  sections: LayoutSectionConfig[],
  edit?: "page" | "drawer"
): ClientCollection => {
  const config = buildTestConfig()
  const settings = config.collections.find(({ slug }) => slug === "settings")!
  // The default routes, so the links stay in reach without the settings' table section.
  delete config.admin!.routes
  settings.admin = { sections, edit }

  return prepareRegistry(config).collections
    .settings as unknown as ClientCollection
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
      buildSettings([
        {
          key: "note",
          label: "Note",
          fields: ["featured_note"],
          position: "side",
        },
        {
          key: "title",
          label: "Title",
          description: "The heading",
          fields: ["title", "featured_recipe_id"],
        },
      ])
    )

    expect(describeCards(main)).toEqual([
      { key: "title", label: "Title", fields: ["title", "featured_recipe_id"] },
    ])
    expect(main[0].description).toBe("The heading")
    expect(describeCards(side)).toEqual([
      { key: "note", label: "Note", fields: ["featured_note"] },
    ])
  })

  it("draws no card beyond the sections, a singleton's fields all in them", () => {
    const { main, side } = listSectionCards(
      buildSettings([
        {
          key: "main",
          label: "Settings",
          fields: ["title", "featured_note", "featured_recipe_id"],
        },
      ])
    )

    expect([...main, ...side].map(({ key }) => key)).toEqual(["main"])
  })

  it("tells each card whether its section opens in a drawer, on its own page or on the shared one", () => {
    const { main } = listSectionCards(
      buildSettings(
        [
          { key: "title", label: "Title", fields: ["title"], edit: "drawer" },
          {
            key: "note",
            label: "Note",
            fields: ["featured_note"],
            edit: "page",
          },
          { key: "recipe", label: "Recipe", fields: ["featured_recipe_id"] },
        ],
        "page"
      )
    )

    expect(
      main.map(({ key, edit, sharesPage }) => ({ key, edit, sharesPage }))
    ).toEqual([
      { key: "title", edit: "drawer", sharesPage: false },
      { key: "note", edit: "page", sharesPage: false },
      { key: "recipe", edit: "page", sharesPage: true },
    ])
  })

  it("gives a section its areas, and a section of areas alone its card", () => {
    const config = buildTestConfig()
    const faq = config.collections.find(({ slug }) => slug === "faq")!
    faq.admin!.sections = [
      { key: "faq", label: "FAQ", fields: ["title"] },
      {
        key: "questions",
        label: "Questions",
        fields: [],
        areas: ["questions"],
      },
    ]

    const { main } = listSectionCards(
      prepareRegistry(config).collections.faq as unknown as ClientCollection
    )

    expect(
      main.map(({ key, fields, areas }) => ({
        key,
        fields: fields.map(({ name }) => name),
        areas: areas.map(({ name }) => name),
      }))
    ).toEqual([
      { key: "faq", fields: ["title"], areas: [] },
      { key: "questions", fields: [], areas: ["questions"] },
    ])
  })
})
