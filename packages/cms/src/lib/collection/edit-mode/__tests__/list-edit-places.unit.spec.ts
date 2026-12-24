import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import type { ClientText } from "../../../config/admin-shared/types/text"
import { listEditPlaces } from "../list-edit-places"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"

const sections: Pick<LayoutSectionConfig<ClientText>, "fields" | "areas">[] = [
  {
    fields: [
      {
        type: LayoutNodeType.TABS,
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
 * Builds the sections, each with whether it shares the singleton's page.
 *
 * @param shares - Per section, whether it shares the page.
 * @returns The sections.
 */
const buildSections = (...shares: boolean[]) =>
  sections.map((section, index) => ({ ...section, sharesPage: shares[index] }))

describe("listEditPlaces", () => {
  it("lists a place per section edited alone, a scope inside one included", () => {
    expect(listEditPlaces(buildSections(false, false))).toEqual([
      ["title", "days"],
      ["note", "faq"],
    ])
  })

  it("lists one place for every section that shares the singleton's page", () => {
    expect(listEditPlaces(buildSections(true, true))).toEqual([
      ["title", "days", "note", "faq"],
    ])
  })

  it("lists the shared page beside a section edited alone", () => {
    expect(listEditPlaces(buildSections(false, true))).toEqual([
      ["note", "faq"],
      ["title", "days"],
    ])
  })
})
