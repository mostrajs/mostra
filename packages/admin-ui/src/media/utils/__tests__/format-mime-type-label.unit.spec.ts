import { formatMimeTypeLabel } from "../format-mime-type-label"

describe("formatMimeTypeLabel", () => {
  it.each([
    ["image/jpeg", "JPG"],
    ["application/pdf", "PDF"],
    [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "DOCX",
    ],
  ])("shows %s as %s", (mimeType, label) => {
    expect(formatMimeTypeLabel(mimeType)).toBe(label)
  })

  it("shows an unknown type by its subtype in capitals", () => {
    expect(formatMimeTypeLabel("video/mp4")).toBe("MP4")
  })
})
