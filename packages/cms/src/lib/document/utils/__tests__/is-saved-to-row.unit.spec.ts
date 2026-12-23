import { isSavedToRow } from "../is-saved-to-row"

describe("isSavedToRow", () => {
  it("writes the row of a published document in a collection without drafts", () => {
    expect(isSavedToRow(false, { mostra_status: "published" })).toBe(true)
  })

  it("writes the row of a draft in a collection with drafts", () => {
    expect(isSavedToRow(true, { mostra_status: "draft" })).toBe(true)
  })

  it("writes the row of a document not stored yet", () => {
    expect(isSavedToRow(true, undefined)).toBe(true)
  })

  it("leaves the row of a published document with drafts alone", () => {
    expect(isSavedToRow(true, { mostra_status: "published" })).toBe(false)
  })
})
