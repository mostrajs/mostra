import { prepareDefaultLocale } from "../prepare-default-locale"

describe("prepareDefaultLocale", () => {
  it("names no base language when the config leaves localization out", () => {
    expect(prepareDefaultLocale(undefined)).toBeNull()
  })

  it.each([
    ["en-US", "en-US"],
    ["en-us", "en-US"],
    ["PL-pl", "pl-PL"],
    ["zh-tw", "zh-TW"],
  ])("spells %s as Medusa stores it, %s", (code, expected) => {
    expect(prepareDefaultLocale({ defaultLocale: code })).toBe(expected)
  })

  it.each(["", "en_US", "en", "en-PL", "english", "xx-YY", 42])(
    "refuses %p, which Medusa seeds no locale for",
    (code) => {
      expect(() =>
        prepareDefaultLocale({ defaultLocale: code as string })
      ).toThrow(
        `localization.defaultLocale: "${String(code)}" is not one of Medusa's locales, such as "en-US". Settings → Store lists them`
      )
    }
  )
})
