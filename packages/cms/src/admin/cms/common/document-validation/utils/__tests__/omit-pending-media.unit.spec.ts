import { createPendingMediaValue } from "../../../../../components/media/utils/pending-media-value"
import { omitPendingMedia } from "../omit-pending-media"

describe("omitPendingMedia", () => {
  it("leaves a chosen file out, alone and in a list", () => {
    expect(omitPendingMedia(createPendingMediaValue())).toBeNull()
    expect(
      omitPendingMedia(["a.png", createPendingMediaValue(), "b.png"])
    ).toEqual(["a.png", "b.png"])
  })

  it("keeps any other value as it is", () => {
    expect(omitPendingMedia("a.png")).toBe("a.png")
    expect(omitPendingMedia(null)).toBeNull()
    expect(omitPendingMedia(0)).toBe(0)
  })
})
