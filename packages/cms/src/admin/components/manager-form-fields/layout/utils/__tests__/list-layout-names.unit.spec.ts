import { listLayoutNames } from "../list-layout-names"
import { LayoutNodeType } from "../../../../../../shared/layout/constants/layout-node-type"

describe("listLayoutNames", () => {
  it("lists the names through groups and rows in the order shown", () => {
    expect(
      listLayoutNames([
        "title",
        {
          type: LayoutNodeType.GROUP,
          label: "Image",
          fields: [
            "image",
            { type: LayoutNodeType.ROW, fields: ["alt", "position"] },
          ],
        },
        { type: LayoutNodeType.ROW, fields: ["cta_label", "cta_href"] },
      ])
    ).toEqual(["title", "image", "alt", "position", "cta_label", "cta_href"])
  })

  it("lists the names through tabs and collapsibles in the order shown", () => {
    expect(
      listLayoutNames([
        {
          type: LayoutNodeType.TABS,
          tabs: [
            { label: "Text", fields: ["title"] },
            {
              label: "Image",
              fields: [
                {
                  type: LayoutNodeType.COLLAPSIBLE,
                  label: "Image",
                  fields: [
                    "image",
                    { type: LayoutNodeType.ROW, fields: ["alt", "position"] },
                  ],
                },
              ],
            },
          ],
        },
        "intro",
      ])
    ).toEqual(["title", "image", "alt", "position", "intro"])
  })

  it("lists a component node's names, listed or mapped to keys", () => {
    expect(
      listLayoutNames([
        {
          type: LayoutNodeType.COMPONENT,
          component: "pair",
          fields: ["cta_href", "cta_external"],
        },
        {
          type: LayoutNodeType.COMPONENT,
          component: "swatch",
          fields: { color: "brand_color" },
        },
      ])
    ).toEqual(["cta_href", "cta_external", "brand_color"])
  })
})
