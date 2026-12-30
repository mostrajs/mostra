import en from "../../../i18n/json/en.json"
import { WILDCARD_LABEL_KEYS } from "../../constants/mime-type-labels"
import { formatAcceptedTypes } from "../format-accepted-types"

/**
 * Translates a key into itself in brackets, so a test tells a translated label from a fixed one.
 *
 * @param key - The key.
 * @returns The key in brackets.
 */
const translate = (key: string): string => `[${key}]`

describe("formatAcceptedTypes", () => {
  it("lists formats by their names and a whole kind by its text", () => {
    expect(formatAcceptedTypes(["image/*", "application/pdf"], translate)).toBe(
      "[media.types.image], PDF"
    )
  })

  it("shows a kind without a text as written", () => {
    expect(formatAcceptedTypes(["font/*"], translate)).toBe("font/*")
  })

  it("has a text for every key it uses", () => {
    expect(Object.values(WILDCARD_LABEL_KEYS)).toEqual(
      Object.keys(en.media.types).map((kind) => `media.types.${kind}`)
    )
  })
})
