import { formatWordList } from "../format-word-list"

describe("formatWordList", () => {
  it("writes nothing for no words", () => {
    expect(formatWordList([], "or")).toBe("")
  })

  it("writes one word as it is", () => {
    expect(formatWordList(["h2"], "or")).toBe("h2")
  })

  it("joins two words with the conjunction", () => {
    expect(formatWordList(["bold", "italic"], "and")).toBe("bold and italic")
  })

  it("separates the words with commas and puts the conjunction before the last", () => {
    expect(formatWordList(["h2", "h3", "h4"], "or")).toBe("h2, h3 or h4")
  })
})
