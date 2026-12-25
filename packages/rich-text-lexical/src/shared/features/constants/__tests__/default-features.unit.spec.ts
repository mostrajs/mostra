import { DEFAULT_FEATURES } from "../default-features"
import { DEFAULT_LINK_POLICY } from "../../../../sanitize/constants/link-policy"

describe("DEFAULT_FEATURES", () => {
  it("lists every built-in feature once, in the toolbar's order, but the Markdown view, off by default", () => {
    expect(DEFAULT_FEATURES.map((feature) => feature.key)).toEqual([
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "inlineCode",
      "subscript",
      "superscript",
      "heading",
      "unorderedList",
      "orderedList",
      "blockquote",
      "link",
      "markdownShortcuts",
      "fullScreen",
      "dragHandle",
    ])
  })

  it("offers headings h2 to h4 and links by the default policy", () => {
    expect(DEFAULT_FEATURES).toContainEqual({
      key: "heading",
      props: { enabledHeadingSizes: ["h2", "h3", "h4"] },
    })
    expect(DEFAULT_FEATURES).toContainEqual({
      key: "link",
      props: { linkPolicy: DEFAULT_LINK_POLICY },
    })
  })
})
