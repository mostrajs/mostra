import { buildTestConfig } from "../../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import type { LayoutSectionConfig } from "../../../../../../lib/config/admin-shared/types/layout"
import { prepareRegistry } from "../../../../../../lib/registry/definition/prepare-registry"
import { pickFormSections } from "../pick-form-sections"

/**
 * Prepares the test recipe as the Admin receives it.
 *
 * @param sections - The sections of its form, or those of the test config when left out.
 * @returns The collection.
 */
const buildRecipe = (sections?: LayoutSectionConfig[]): ClientCollection => {
  const config = buildTestConfig()
  const recipe = config.collections.find(({ slug }) => slug === "recipe")!

  if (sections) {
    recipe.admin = { sections }
  }

  return prepareRegistry(config).collections
    .recipe as unknown as ClientCollection
}

/**
 * Reduces a collection to what a test compares: the names of its sections, fields and areas.
 *
 * @param collection - The collection.
 * @returns The sections' keys and the fields' and the areas' names.
 */
const describeNames = ({ admin, fields, areas }: ClientCollection) => ({
  sections: admin.sections.map(({ key }) => key),
  fields: fields.map(({ name }) => name),
  areas: areas.map(({ name }) => name),
})

describe("pickFormSections", () => {
  it("gives the collection itself without keys", () => {
    const recipe = buildRecipe()

    expect(pickFormSections(recipe)).toBe(recipe)
  })

  it("keeps every field and area with the keys of every section", () => {
    const recipe = buildRecipe()

    expect(
      describeNames(pickFormSections(recipe, ["recipe", "media", "content"]))
    ).toEqual(describeNames(recipe))
  })

  it("keeps one section with its fields, and leaves out an area of another section", () => {
    expect(describeNames(pickFormSections(buildRecipe(), ["media"]))).toEqual({
      sections: ["media"],
      fields: ["cover", "gallery"],
      areas: [],
    })
  })

  it("keeps the area of a section of areas alone", () => {
    expect(describeNames(pickFormSections(buildRecipe(), ["content"]))).toEqual(
      {
        sections: ["content"],
        fields: [],
        areas: ["sections"],
      }
    )
  })

  it("keeps the fields inside a section's tabs, rows and component nodes", () => {
    const laidOut = ["title", "notes", "servings", "vegan", "labels"]
    const recipe = buildRecipe([
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: "tabs",
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "More",
                fields: [
                  { type: "row", fields: ["servings", "vegan"] },
                  {
                    type: "component",
                    component: "pair",
                    fields: { text: "notes", tags: "labels" },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        key: "rest",
        label: "Rest",
        fields: buildRecipe()
          .fields.map(({ name }) => name)
          .filter((name) => !laidOut.includes(name)),
        areas: ["sections"],
      },
    ])

    const { fields } = describeNames(pickFormSections(recipe, ["product"]))

    expect([...fields].sort()).toEqual([...laidOut].sort())
  })

  it("leaves the whole collection as it was", () => {
    const recipe = buildRecipe()
    const before = describeNames(recipe)

    pickFormSections(recipe, ["media"])

    expect(describeNames(recipe)).toEqual(before)
  })
})
