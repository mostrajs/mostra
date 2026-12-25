import { buildPendingMediaValue } from "../../../../../components/media/utils/pending-media-value"
import { pickUploadedMedia } from "../pick-uploaded-media"

describe("pickUploadedMedia", () => {
  it("leaves a chosen file out, alone and in a list", () => {
    expect(pickUploadedMedia(buildPendingMediaValue())).toBeNull()
    expect(
      pickUploadedMedia(["a.png", buildPendingMediaValue(), "b.png"])
    ).toEqual(["a.png", "b.png"])
  })

  it("keeps any other value as it is", () => {
    expect(pickUploadedMedia("a.png")).toBe("a.png")
    expect(pickUploadedMedia(null)).toBeNull()
    expect(pickUploadedMedia(0)).toBe(0)
  })
})
