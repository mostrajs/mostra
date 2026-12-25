import { DEFAULT_LINK_POLICY } from "@mostrajs/cms/shared"
import { BoldFeature } from "../../../shared/features/bold-feature"
import { DEFAULT_FEATURES } from "../../../shared/features/constants/default-features"
import { HeadingFeature } from "../../../shared/features/heading-feature"
import { LinkFeature } from "../../../shared/features/link-feature"
import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../shared/types/feature"
import type { RichTextFeaturesParams } from "../../types/lexical-editor-options"
import { prepareRichTextFeatures } from "../prepare-rich-text-features"

const ROOT_FEATURES: ResolvedRichTextFeature[] = [{ key: "italic", props: {} }]

const PARAMS: RichTextFeaturesParams = {
  defaultFeatures: DEFAULT_FEATURES,
  rootFeatures: ROOT_FEATURES,
}

describe("prepareRichTextFeatures", () => {
  it("takes the root features when the features are left out", () => {
    expect(prepareRichTextFeatures(undefined, PARAMS)).toBe(ROOT_FEATURES)
  })

  it("resolves a list: each feature's props, the last of two with one key", () => {
    const features = [
      BoldFeature(),
      HeadingFeature({ enabledHeadingSizes: ["h4", "h2", "h2"] }),
      LinkFeature(),
      HeadingFeature(),
    ]

    expect(prepareRichTextFeatures(features, PARAMS)).toEqual([
      { key: "bold", props: {} },
      { key: "link", props: { linkPolicy: DEFAULT_LINK_POLICY } },
      {
        key: "heading",
        props: { enabledHeadingSizes: ["h1", "h2", "h3", "h4", "h5", "h6"] },
      },
    ])
  })

  it("fills the keys a link policy leaves out from the default policy", () => {
    const features = [LinkFeature({ linkPolicy: { protocols: ["https"] } })]

    expect(prepareRichTextFeatures(features, PARAMS)).toEqual([
      {
        key: "link",
        props: {
          linkPolicy: {
            protocols: ["https"],
            relative: DEFAULT_LINK_POLICY.relative,
          },
        },
      },
    ])
  })

  it("runs a function once with a copy of its params", () => {
    const features = jest.fn((params) => {
      params.defaultFeatures.length = 0

      return [BoldFeature(), ...params.rootFeatures]
    })

    expect(prepareRichTextFeatures(features, PARAMS)).toEqual([
      { key: "bold", props: {} },
      { key: "italic", props: {} },
    ])
    expect(features).toHaveBeenCalledTimes(1)
    expect(DEFAULT_FEATURES.length).toBeGreaterThan(0)
  })

  it.each([
    ["a value that is not a list", "bold", /"features" must be a list/],
    [
      "a value that is not one of the package's features",
      ["bold"],
      /"features" must hold the package's features/,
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
    [
      "link protocols that are not a list",
      [{ key: "link", props: { linkPolicy: { protocols: "https" } } }],
      /the "link" feature: linkPolicy takes "protocols" as a list/,
    ],
    [
      "a link protocol that runs code",
      [{ key: "link", props: { linkPolicy: { protocols: ["javascript"] } } }],
      /the "link" feature: linkPolicy "javascript" can run code/,
    ],
  ])("refuses %s", (_name, features, message) => {
    expect(() =>
      prepareRichTextFeatures(features as unknown as RichTextFeature[], PARAMS)
    ).toThrow(message)
  })

  it("refuses a function that throws, with its message", () => {
    expect(() =>
      prepareRichTextFeatures(() => {
        throw new Error("no features")
      }, PARAMS)
    ).toThrow('the "features" function threw: no features')
  })
})
