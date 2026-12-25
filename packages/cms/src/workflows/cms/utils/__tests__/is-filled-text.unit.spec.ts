import { isFilledText } from "../is-filled-text"

describe("isFilledText", () => {
  it("answers yes for a text with something in it", () => {
    expect(isFilledText("soup")).toBe(true)
  })

  it("answers no for an empty text, null and a value that is no text", () => {
    expect(isFilledText("")).toBe(false)
    expect(isFilledText(null)).toBe(false)
    expect(isFilledText(2)).toBe(false)
  })
})
