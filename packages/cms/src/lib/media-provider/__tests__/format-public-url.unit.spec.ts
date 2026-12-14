import { formatPublicUrl } from "../format-public-url"

describe("formatPublicUrl", () => {
  it("appends the key to the address", () => {
    expect(formatPublicUrl("https://cdn.example.com", "a.jpg")).toBe(
      "https://cdn.example.com/a.jpg"
    )
  })

  it("drops the slashes the address ends with", () => {
    expect(formatPublicUrl("http://localhost:9000/static//", "a.jpg")).toBe(
      "http://localhost:9000/static/a.jpg"
    )
  })

  it("encodes each segment of the key and keeps its slashes", () => {
    expect(
      formatPublicUrl("https://cdn.example.com", "team/our photo #1.jpg")
    ).toBe("https://cdn.example.com/team/our%20photo%20%231.jpg")
  })

  it("hands the function the key encoded per segment", () => {
    expect(
      formatPublicUrl(
        (encodedKey) => `https://images.example.com/w=800/${encodedKey}`,
        "team/our photo #1.jpg"
      )
    ).toBe("https://images.example.com/w=800/team/our%20photo%20%231.jpg")
  })
})
