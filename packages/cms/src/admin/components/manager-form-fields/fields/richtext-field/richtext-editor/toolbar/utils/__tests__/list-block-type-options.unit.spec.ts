import type { ResolvedRichTextFeature } from "../../../../../../../../../shared/rich-text/types/feature"
import { listBlockTypeOptions } from "../list-block-type-options"

const BOLD: ResolvedRichTextFeature = { key: "bold", props: {} }
const QUOTE: ResolvedRichTextFeature = { key: "blockquote", props: {} }

/**
 * Builds a heading feature of the given levels.
 *
 * @param sizes - The levels.
 * @returns The feature.
 */
const buildHeadingFeature = (
  ...sizes: ("h1" | "h2" | "h3" | "h4")[]
): ResolvedRichTextFeature => ({
  key: "heading",
  props: { enabledHeadingSizes: sizes },
})

describe("listBlockTypeOptions", () => {
  it("offers a paragraph, the heading feature's sizes and a quote, in that order whatever the field's", () => {
    expect(
      listBlockTypeOptions(
        { features: [BOLD, buildHeadingFeature("h2", "h3"), QUOTE] },
        "paragraph"
      )
    ).toEqual({ options: ["paragraph", "h2", "h3", "quote"], visible: true })
    expect(
      listBlockTypeOptions(
        { features: [QUOTE, buildHeadingFeature("h2", "h3")] },
        "paragraph"
      ).options
    ).toEqual(["paragraph", "h2", "h3", "quote"])
  })

  it("leaves out what the field lacks, and shows with quotes alone", () => {
    expect(listBlockTypeOptions({ features: [QUOTE] }, "paragraph")).toEqual({
      options: ["paragraph", "quote"],
      visible: true,
    })
  })

  it("hides in a field without headings and quotes, or whose heading feature has no size", () => {
    const lists: ResolvedRichTextFeature[] = [
      BOLD,
      { key: "unorderedList", props: {} },
    ]

    expect(listBlockTypeOptions({ features: lists }, "paragraph")).toEqual({
      options: ["paragraph"],
      visible: false,
    })
    expect(
      listBlockTypeOptions({ features: [buildHeadingFeature()] }, "paragraph")
        .visible
    ).toBe(false)
    expect(listBlockTypeOptions({ features: [BOLD] }, "list").visible).toBe(
      false
    )
    expect(listBlockTypeOptions({ features: [BOLD] }, null).visible).toBe(false)
  })

  it("shows while the selection sits in a block the field does not allow, offering a paragraph", () => {
    expect(listBlockTypeOptions({ features: [BOLD] }, "h2")).toEqual({
      options: ["paragraph"],
      visible: true,
    })
    expect(
      listBlockTypeOptions({ features: [buildHeadingFeature("h2")] }, "h4")
    ).toEqual({
      options: ["paragraph", "h2"],
      visible: true,
    })
  })
})
