import { findFeature } from "../find-feature"
import type { ResolvedRichTextFeature } from "../../types/feature"

const features: ResolvedRichTextFeature[] = [
  { key: "bold", props: {} },
  { key: "heading", props: { enabledHeadingSizes: ["h2"] } },
]

describe("findFeature", () => {
  it("returns the field's feature of a key, with its options", () => {
    expect(findFeature(features, "heading")).toEqual({
      key: "heading",
      props: { enabledHeadingSizes: ["h2"] },
    })
  })

  it("returns nothing for a feature the field lacks", () => {
    expect(findFeature(features, "link")).toBeUndefined()
  })
})
