import { BoldFeature } from "../../../../shared/rich-text/features/bold-feature"
import { DEFAULT_FEATURES } from "../../../../shared/rich-text/features/constants/default-features"
import { HeadingFeature } from "../../../../shared/rich-text/features/heading-feature"
import { LinkFeature } from "../../../../shared/rich-text/features/link-feature"
import type { RichTextFeature } from "../../../../shared/rich-text/types/feature"
import { prepareRichTextFeatures } from "../prepare-rich-text-features"
import { DEFAULT_LINK_POLICY } from "../../../../shared/sanitize/constants/link-policy"

const PATH = "config: richText"

describe("prepareRichTextFeatures", () => {
  it("takes the fallback when the features are left out", () => {
    expect(
      prepareRichTextFeatures(
        undefined,
        { defaultFeatures: DEFAULT_FEATURES },
        DEFAULT_FEATURES,
        PATH
      )
    ).toBe(DEFAULT_FEATURES)
  })

  it("resolves a list: each feature's props, the last of two with one key", () => {
    const features = [
      BoldFeature(),
      HeadingFeature({ enabledHeadingSizes: ["h4", "h2", "h2"] }),
      LinkFeature(),
      HeadingFeature(),
    ]

    expect(
      prepareRichTextFeatures(
        features,
        { defaultFeatures: DEFAULT_FEATURES },
        DEFAULT_FEATURES,
        PATH
      )
    ).toEqual([
      { key: "bold", props: {} },
      { key: "link", props: { linkPolicy: DEFAULT_LINK_POLICY } },
      {
        key: "heading",
        props: { enabledHeadingSizes: ["h1", "h2", "h3", "h4", "h5", "h6"] },
      },
    ])
  })

  it("runs a function once with a copy of its params", () => {
    const features = jest.fn(({ defaultFeatures }) => {
      defaultFeatures.length = 0

      return [BoldFeature()]
    })

    expect(
      prepareRichTextFeatures(
        features,
        { defaultFeatures: DEFAULT_FEATURES },
        [],
        PATH
      )
    ).toEqual([{ key: "bold", props: {} }])
    expect(features).toHaveBeenCalledTimes(1)
    expect(DEFAULT_FEATURES.length).toBeGreaterThan(0)
  })

  it.each([
    ["a value that is not a list", "bold", /"features" must be a list/],
    [
      "a value that is not one of the plugin's features",
      ["bold"],
      /"features" must hold the plugin's features/,
    ],
    [
      "props that are not an object",
      [{ key: "bold", props: "big" }],
      /the "bold" feature: its props must be an object/,
    ],
    [
      "heading sizes outside h1 to h6",
      [{ key: "heading", props: { enabledHeadingSizes: ["h7"] } }],
      /"enabledHeadingSizes" must be a list of h1 to h6/,
    ],
  ])("refuses %s", (_name, features, message) => {
    expect(() =>
      prepareRichTextFeatures(
        features as unknown as RichTextFeature[],
        { defaultFeatures: DEFAULT_FEATURES },
        DEFAULT_FEATURES,
        PATH
      )
    ).toThrow(message)
  })

  it("refuses a function that throws, naming where it sits", () => {
    expect(() =>
      prepareRichTextFeatures(
        () => {
          throw new Error("no features")
        },
        { defaultFeatures: DEFAULT_FEATURES },
        DEFAULT_FEATURES,
        PATH
      )
    ).toThrow(/config: richText: the "features" function threw: no features/)
  })
})
