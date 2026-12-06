import { escapeHtml } from "../escape-html"

describe("escapeHtml", () => {
  it("writes each character HTML reads as markup as its entity", () => {
    expect(escapeHtml(`<a href="x" title='y'>R&D</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;R&amp;D&lt;/a&gt;"
    )
  })

  it("keeps every other character, line breaks and non-ASCII text included", () => {
    expect(escapeHtml("Zażółć\ngęślą jaźń 25 °C")).toBe(
      "Zażółć\ngęślą jaźń 25 °C"
    )
  })

  it("escapes an entity already written, so it shows as written", () => {
    expect(escapeHtml("&amp;")).toBe("&amp;amp;")
  })
})
