import { BoldFeature } from "../../shared/features/bold-feature"
import { DEFAULT_FEATURES } from "../../shared/features/constants/default-features"
import { ItalicFeature } from "../../shared/features/italic-feature"
import type { RichTextSettings } from "../../shared/types/settings"
import { lexicalEditor } from "../lexical-editor"

const ROOT_SETTINGS: RichTextSettings = {
  features: [{ key: "italic", props: {} }],
}

describe("lexicalEditor", () => {
  it("has the name the Admin registers the editor under", () => {
    expect(lexicalEditor().name).toBe("lexical")
  })

  it("takes the built-in features without options and without a root editor", () => {
    expect(lexicalEditor().prepareSettings({})).toEqual({
      features: DEFAULT_FEATURES,
    })
  })

  it("takes the root editor's features on a field without options", () => {
    expect(
      lexicalEditor().prepareSettings({ rootSettings: ROOT_SETTINGS })
    ).toEqual(ROOT_SETTINGS)
  })

  it("gives a function of features the built-in and the root ones", () => {
    const features = jest.fn(() => [BoldFeature(), ItalicFeature()])

    lexicalEditor({ features }).prepareSettings({ rootSettings: ROOT_SETTINGS })

    expect(features).toHaveBeenCalledWith({
      defaultFeatures: DEFAULT_FEATURES,
      rootFeatures: ROOT_SETTINGS.features,
    })
  })

  it("resolves the settings to plain JSON, as the Admin gets them", () => {
    const settings = lexicalEditor().prepareSettings({})

    expect(JSON.parse(JSON.stringify(settings))).toEqual(settings)
  })
})
