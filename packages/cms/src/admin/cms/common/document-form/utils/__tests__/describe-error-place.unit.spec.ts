import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import { ColumnPosition } from "../../../../../../shared/layout/constants/column-position"
import { describeErrorPlace } from "../describe-error-place"
import { LayoutNodeType } from "../../../../../../shared/layout/constants/layout-node-type"

/** A collection with a plain section, one with tabs, one without a label, and one of an area. */
const collection = {
  admin: {
    sections: [
      {
        key: "seo",
        label: "SEO",
        position: ColumnPosition.SIDE,
        fields: ["slug"],
      },
      {
        key: "product",
        label: "Product",
        position: ColumnPosition.MAIN,
        fields: [
          {
            type: LayoutNodeType.TABS,
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "Delivery",
                fields: [
                  { type: LayoutNodeType.ROW, fields: ["note", "days"] },
                ],
              },
            ],
          },
        ],
      },
      { key: "plain", position: ColumnPosition.MAIN, fields: ["summary"] },
      {
        key: "content",
        label: "Content",
        position: ColumnPosition.MAIN,
        fields: [],
        areas: ["sections"],
      },
      {
        key: "faq",
        label: "FAQ",
        position: ColumnPosition.MAIN,
        fields: [],
        areas: ["faq"],
      },
    ],
  },
  fields: [
    { name: "title", label: "Title" },
    { name: "slug", label: "Address" },
    { name: "note", label: "Note" },
    { name: "days", label: "Days" },
    { name: "summary", label: "Summary" },
  ],
  areas: [
    { name: "sections", label: "Sections" },
    { name: "faq", label: "FAQ" },
  ],
} as unknown as ClientCollection

describe("describeErrorPlace", () => {
  it("names a field by its section's label and its own", () => {
    expect(describeErrorPlace(collection, "slug")).toBe("SEO, Address")
  })

  it("finds the section of a field inside a tab", () => {
    expect(describeErrorPlace(collection, "days")).toBe("Product, Days")
  })

  it("places an error in a block at the document's area", () => {
    expect(describeErrorPlace(collection, "sections.2.heading")).toBe(
      "Content, Sections"
    )
  })

  it("names a field alone when its section has no label", () => {
    expect(describeErrorPlace(collection, "summary")).toBe("Summary")
  })

  it("names once a label the section shares with what it holds", () => {
    expect(describeErrorPlace(collection, "faq")).toBe("FAQ")
  })

  it.each(["gone", "gone.1.heading", ""])(
    "finds no place for the path %p, which no field has",
    (path) => {
      expect(describeErrorPlace(collection, path)).toBeUndefined()
    }
  )
})
