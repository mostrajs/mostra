import { buildTestConfig } from "../../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import type { LayoutSectionConfig } from "../../../../../../lib/config/admin-shared/types/layout"
import { prepareRegistry } from "../../../../../../lib/registry/definition/prepare-registry"
import { pickFormSections } from "../pick-form-sections"
import { LayoutNodeType } from "../../../../../../shared/layout/constants/layout-node-type"

/**
 * Prepares the test post as the Admin receives it.
 *
 * @param sections - The sections of its form, or those of the test config when left out.
 * @returns The collection.
 */
const buildPost = (sections?: LayoutSectionConfig[]): ClientCollection => {
  const config = buildTestConfig()
  const post = config.collections.find(({ slug }) => slug === "post")!

  if (sections) {
    post.admin = { sections }
  }

  return prepareRegistry(config).collections.post as unknown as ClientCollection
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
    const post = buildPost()

    expect(pickFormSections(post)).toBe(post)
  })

  it("keeps every field and area with the keys of every section", () => {
    const post = buildPost()

    expect(
      describeNames(
        pickFormSections(post, ["post", "media", "content", "details"])
      )
    ).toEqual(describeNames(post))
  })

  it("keeps one section with its fields, and leaves out an area of another section", () => {
    expect(describeNames(pickFormSections(buildPost(), ["media"]))).toEqual({
      sections: ["media"],
      fields: ["cover", "gallery"],
      areas: [],
    })
  })

  it("keeps the area of a section of areas alone", () => {
    expect(describeNames(pickFormSections(buildPost(), ["content"]))).toEqual({
      sections: ["content"],
      fields: [],
      areas: ["sections"],
    })
  })

  it("keeps the fields inside a section's tabs, rows and component nodes", () => {
    const laidOut = ["title", "notes", "reading_time", "featured", "keywords"]
    const post = buildPost([
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: LayoutNodeType.TABS,
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "More",
                fields: [
                  {
                    type: LayoutNodeType.ROW,
                    fields: ["reading_time", "featured"],
                  },
                  {
                    type: LayoutNodeType.COMPONENT,
                    component: "pair",
                    fields: { text: "notes", tags: "keywords" },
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
        fields: buildPost()
          .fields.map(({ name }) => name)
          .filter((name) => !laidOut.includes(name)),
        areas: ["sections"],
      },
    ])

    const { fields } = describeNames(pickFormSections(post, ["product"]))

    expect([...fields].sort()).toEqual([...laidOut].sort())
  })

  it("leaves the whole collection as it was", () => {
    const post = buildPost()
    const before = describeNames(post)

    pickFormSections(post, ["media"])

    expect(describeNames(post)).toEqual(before)
  })
})
