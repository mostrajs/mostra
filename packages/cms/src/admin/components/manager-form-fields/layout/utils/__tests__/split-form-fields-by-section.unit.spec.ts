import { splitFormFieldsBySection } from "../split-form-fields-by-section"
import { ColumnPosition } from "../../../../../../shared/layout/constants/column-position"
import { LayoutNodeType } from "../../../../../../shared/layout/constants/layout-node-type"

const items = ["title", "slug", "seo_title", "seo_description", "intro"].map(
  (name) => ({ name })
)

describe("splitFormFieldsBySection", () => {
  it("keeps the items in no section in their order", () => {
    expect(
      splitFormFieldsBySection(items, [
        { label: "SEO", fields: ["seo_title", "seo_description"] },
      ]).unsectioned
    ).toEqual([{ name: "title" }, { name: "slug" }, { name: "intro" }])
  })

  it("lays each section's items out in the section's order, apart by column", () => {
    const { main, side } = splitFormFieldsBySection(items, [
      { label: "Intro", fields: ["intro"] },
      {
        label: "SEO",
        description: "How search engines show the page",
        fields: ["seo_description", "seo_title"],
        position: ColumnPosition.SIDE,
      },
    ])

    expect(main).toEqual([{ label: "Intro", layout: ["intro"] }])
    expect(side).toEqual([
      {
        label: "SEO",
        description: "How search engines show the page",
        position: ColumnPosition.SIDE,
        layout: ["seo_description", "seo_title"],
      },
    ])
  })

  it("keeps the items of a group and a row out of the unsectioned ones, and prunes them to what the form shows", () => {
    const { unsectioned, main } = splitFormFieldsBySection(items, [
      {
        label: "SEO",
        fields: [
          {
            type: LayoutNodeType.GROUP,
            label: "Search",
            fields: [
              {
                type: LayoutNodeType.ROW,
                fields: ["seo_title", "seo_description"],
              },
              "missing",
            ],
          },
        ],
      },
    ])

    expect(unsectioned).toEqual([
      { name: "title" },
      { name: "slug" },
      { name: "intro" },
    ])
    expect(main).toEqual([
      {
        label: "SEO",
        layout: [
          {
            type: LayoutNodeType.GROUP,
            label: "Search",
            fields: [
              {
                type: LayoutNodeType.ROW,
                fields: ["seo_title", "seo_description"],
              },
            ],
          },
        ],
      },
    ])
  })

  it("leaves out a section whose items the form does not show", () => {
    expect(
      splitFormFieldsBySection(items, [
        { label: "Extra", fields: ["missing"] },
        {
          label: "Empty group",
          fields: [
            {
              type: LayoutNodeType.GROUP,
              label: "Missing",
              fields: ["missing"],
            },
          ],
        },
      ]).main
    ).toEqual([])
  })
})
