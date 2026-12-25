import { validateNotBaseLocale } from "../validate-not-base-locale"

describe("validateNotBaseLocale", () => {
  it("takes a language other than the base", () => {
    expect(() => validateNotBaseLocale("de-DE", "en-US")).not.toThrow()
  })

  it("takes any language in a config without a base language", () => {
    expect(() => validateNotBaseLocale("de-DE", null)).not.toThrow()
  })

  it("refuses the base language", () => {
    expect(() => validateNotBaseLocale("en-US", "en-US")).toThrow(
      expect.objectContaining({
        type: "invalid_data",
        message:
          '"en-US" is the base language. Its values are the document\'s own, so they have no translation.',
      })
    )
  })
})
