import type { LayoutSectionConfig } from "../../../config/types/layout"
import type { ClientText } from "../../../config/types/text"
import { listEditPlaces } from "../list-edit-places"

const sections: Pick<LayoutSectionConfig<ClientText>, "fields" | "areas">[] = [
  {
    fields: [
      {
        type: "tabs",
        tabs: [
          { label: "Basics", fields: ["title"] },
          { label: "Delivery", validationScope: true, fields: ["days"] },
        ],
      },
    ],
  },
  { fields: ["note"], areas: ["faq"] },
]

/**
 * Gives each section whether it shares the singleton's page.
 *
 * @param shares - Per section, whether it shares the page.
 * @returns The sections.
 */
const sectionsWith = (...shares: boolean[]) =>
  sections.map((section, index) => ({ ...section, sharesPage: shares[index] }))

describe("listEditPlaces", () => {
  it("lists a place per section edited alone, a scope inside one included", () => {
    expect(listEditPlaces(sectionsWith(false, false))).toEqual([
      ["title", "days"],
      ["note", "faq"],
    ])
  })

  it("lists one place for every section that shares the singleton's page", () => {
    expect(listEditPlaces(sectionsWith(true, true))).toEqual([
      ["title", "days", "note", "faq"],
    ])
  })

  it("lists the shared page beside a section edited alone", () => {
    expect(listEditPlaces(sectionsWith(false, true))).toEqual([
      ["note", "faq"],
      ["title", "days"],
    ])
  })
})
