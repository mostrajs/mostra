import { formatTranslationReference } from "../format-translation-reference"

describe("formatTranslationReference", () => {
  it.each([
    ["TestPost", "test_post"],
    ["ContentBlockCardGrid", "content_block_card_grid"],
  ])("names %s as Medusa's settings do, %s", (key, reference) => {
    expect(formatTranslationReference(key)).toBe(reference)
  })
})
