import {
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  HEADING,
  INLINE_CODE,
  ITALIC_STAR,
  LINK,
  ORDERED_LIST,
  QUOTE,
  STRIKETHROUGH,
  UNORDERED_LIST,
} from "@lexical/markdown"
import { DEFAULT_FEATURES } from "../../../../../shared/features/constants/default-features"
import type { ResolvedRichTextFeature } from "../../../../../shared/types/feature"
import { listFeatureMarkdownTransformers } from "../list-feature-markdown-transformers"

/**
 * Resolves the default features as the registry would, headings `h2` and `h3`.
 *
 * @returns The features.
 */
const resolveDefaults = (): ResolvedRichTextFeature[] =>
  DEFAULT_FEATURES.map((feature) =>
    feature.key === "heading"
      ? { key: "heading", props: { enabledHeadingSizes: ["h2", "h3"] } }
      : feature
  ) as ResolvedRichTextFeature[]

describe("listFeatureMarkdownTransformers", () => {
  it("lists the Markdown of the default features, with a heading of the field's own", () => {
    const markdown = listFeatureMarkdownTransformers({
      features: resolveDefaults(),
    })
    const elements = markdown.filter(({ type }) => type === "element")

    expect(markdown).not.toContain(HEADING)
    expect(elements).toHaveLength(4)
    expect(markdown).toEqual(
      expect.arrayContaining([
        QUOTE,
        UNORDERED_LIST,
        ORDERED_LIST,
        INLINE_CODE,
        BOLD_ITALIC_STAR,
        BOLD_STAR,
        ITALIC_STAR,
        STRIKETHROUGH,
        LINK,
      ])
    )
  })

  it("lists the longer marks of bold before italic, whatever the field's order", () => {
    const markdown = listFeatureMarkdownTransformers({
      features: [
        { key: "italic", props: {} },
        { key: "bold", props: {} },
      ],
    })

    expect(markdown.indexOf(BOLD_ITALIC_STAR)).toBeLessThan(
      markdown.indexOf(BOLD_STAR)
    )
    expect(markdown.indexOf(BOLD_STAR)).toBeLessThan(
      markdown.indexOf(ITALIC_STAR)
    )
  })

  it("reads the link only in a field with links", () => {
    const features = resolveDefaults()

    expect(listFeatureMarkdownTransformers({ features })).toContain(LINK)
    expect(
      listFeatureMarkdownTransformers({
        features: features.filter(({ key }) => key !== "link"),
      })
    ).not.toContain(LINK)
  })

  it("lists only bold for a field of bold alone", () => {
    expect(
      listFeatureMarkdownTransformers({
        features: [{ key: "bold", props: {} }],
      })
    ).toEqual([BOLD_STAR, BOLD_UNDERSCORE])
  })

  it("lists no heading for a field whose heading feature has no level", () => {
    expect(
      listFeatureMarkdownTransformers({
        features: [{ key: "heading", props: { enabledHeadingSizes: [] } }],
      })
    ).toEqual([])
  })

  it("lists nothing for a field without a feature Markdown writes", () => {
    expect(
      listFeatureMarkdownTransformers({
        features: [
          { key: "underline", props: {} },
          { key: "subscript", props: {} },
        ],
      })
    ).toEqual([])
  })
})
