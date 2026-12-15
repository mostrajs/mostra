import type { LayoutSectionConfig } from "../../config/types/layout"
import type { ClientText } from "../../config/types/text"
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

describe("listEditPlaces", () => {
  it("lists a place per section in drawers, a scope inside one included", () => {
    expect(listEditPlaces(sections, "drawer")).toEqual([
      ["title", "days"],
      ["note", "faq"],
    ])
  })

  it("lists one place for every section on the page", () => {
    expect(listEditPlaces(sections, "page")).toEqual([
      ["title", "days", "note", "faq"],
    ])
  })
})
