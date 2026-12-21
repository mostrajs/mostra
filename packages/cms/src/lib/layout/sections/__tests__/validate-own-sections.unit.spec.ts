import type { LayoutSectionConfig } from "../../../config"
import { validateOwnSections } from "../validate-own-sections"

const PATH = 'collection "recipe"'

describe("validateOwnSections", () => {
  it("accepts sections that lay out their own fields", () => {
    expect(() =>
      validateOwnSections([{ key: "main", fields: ["title"] }], PATH)
    ).not.toThrow()
  })

  it.each([[[]], [undefined]])(
    "rejects the sections %p, which are no list of one at least",
    (sections) => {
      expect(() =>
        validateOwnSections(sections as unknown as LayoutSectionConfig[], PATH)
      ).toThrow(
        `${PATH}: admin needs "sections", at least one, that hold every field and area`
      )
    }
  )

  it("rejects a section that names another collection", () => {
    const sections = [
      { key: "main", fields: ["title"] },
      { key: "links", collection: "link" },
    ] as unknown as LayoutSectionConfig[]

    expect(() => validateOwnSections(sections, PATH)).toThrow(
      `${PATH}: admin section [1] lays out its own fields alone: show another collection's table on a route, in admin "routes"`
    )
  })
})
