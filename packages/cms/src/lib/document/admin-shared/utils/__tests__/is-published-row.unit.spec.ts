import { isPublishedRow } from "../is-published-row"

describe("isPublishedRow", () => {
  it("answers yes for a published row", () => {
    expect(isPublishedRow({ mostra_status: "published" })).toBe(true)
  })

  it("answers no for a draft row", () => {
    expect(isPublishedRow({ mostra_status: "draft" })).toBe(false)
  })

  it("answers no for a document not stored yet", () => {
    expect(isPublishedRow(undefined)).toBe(false)
  })
})
