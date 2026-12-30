import { buildPendingMediaValue } from "../../../../shared/media/pending-media-value"
import { getFieldValue } from "../get-field-value"

describe("getFieldValue", () => {
  it("gives a record's id or URL, as the field stores", () => {
    const cover = { id: "cover-1", url: "/static/cover.png" }

    expect(getFieldValue(cover, "id")).toBe("cover-1")
    expect(getFieldValue(cover, "url")).toBe("/static/cover.png")
  })

  it("gives a chosen file's own value, not the URL of its preview", () => {
    const id = buildPendingMediaValue()

    expect(getFieldValue({ id, url: "blob:preview" }, "url")).toBe(id)
  })
})
