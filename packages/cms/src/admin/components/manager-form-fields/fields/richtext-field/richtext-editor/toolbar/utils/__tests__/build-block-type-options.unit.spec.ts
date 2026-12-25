import type { ResolvedRichTextFeature } from "../../../../../../../../../shared/rich-text/types/feature"
import { buildBlockTypeOptions } from "../build-block-type-options"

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

describe("buildBlockTypeOptions", () => {
  it("offers a paragraph, the heading feature's sizes and a quote, in that order whatever the field's", () => {
    expect(
      buildBlockTypeOptions(
        { features: [BOLD, buildHeadingFeature("h2", "h3"), QUOTE] },
        "paragraph"
      )
    ).toEqual({ options: ["paragraph", "h2", "h3", "quote"], visible: true })
    expect(
      buildBlockTypeOptions(
        { features: [QUOTE, buildHeadingFeature("h2", "h3")] },
        "paragraph"
      ).options
    ).toEqual(["paragraph", "h2", "h3", "quote"])
  })

  it("leaves out what the field lacks, and shows with quotes alone", () => {
    expect(buildBlockTypeOptions({ features: [QUOTE] }, "paragraph")).toEqual({
      options: ["paragraph", "quote"],
      visible: true,
    })
  })

  it("hides in a field without headings and quotes, or whose heading feature has no size", () => {
    const lists: ResolvedRichTextFeature[] = [
      BOLD,
      { key: "unorderedList", props: {} },
    ]

    expect(buildBlockTypeOptions({ features: lists }, "paragraph")).toEqual({
      options: ["paragraph"],
      visible: false,
    })
    expect(
      buildBlockTypeOptions({ features: [buildHeadingFeature()] }, "paragraph")
        .visible
    ).toBe(false)
    expect(buildBlockTypeOptions({ features: [BOLD] }, "list").visible).toBe(
      false
    )
    expect(buildBlockTypeOptions({ features: [BOLD] }, null).visible).toBe(
      false
    )
  })

  it("shows while the selection sits in a block the field does not allow, offering a paragraph", () => {
    expect(buildBlockTypeOptions({ features: [BOLD] }, "h2")).toEqual({
      options: ["paragraph"],
      visible: true,
    })
    expect(
      buildBlockTypeOptions({ features: [buildHeadingFeature("h2")] }, "h4")
    ).toEqual({
      options: ["paragraph", "h2"],
      visible: true,
    })
  })
})
