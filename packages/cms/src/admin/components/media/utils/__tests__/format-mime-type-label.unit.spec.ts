import { formatMimeTypeLabels } from "../format-mime-type-label"

describe("formatMimeTypeLabels", () => {
  it("lists the short labels, an unknown type by its subtype in capitals", () => {
    expect(
      formatMimeTypeLabels([
        "image/jpeg",
        "image/png",
        "application/pdf",
        "video/mp4",
      ])
    ).toBe("JPG, PNG, PDF, MP4")
  })

  it("shows a wildcard as written", () => {
    expect(formatMimeTypeLabels(["image/*", "application/pdf"])).toBe(
      "image/*, PDF"
    )
  })
})
