import { formatMediaName } from "../format-media-name"

describe("formatMediaName", () => {
  it("shows the file name, or without one the URL's last segment", () => {
    expect(formatMediaName({ filename: "photo.png", url: "/x" })).toBe(
      "photo.png"
    )
    expect(
      formatMediaName({ url: "http://localhost/static/my%20photo.png?v=1" })
    ).toBe("my photo.png")
  })
})
