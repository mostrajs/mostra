import { isSavedToRow } from "../is-saved-to-row"
import { DocumentStatus } from "../../../collection"

describe("isSavedToRow", () => {
  it("writes the row of a published document in a collection without drafts", () => {
    expect(
      isSavedToRow(false, { mostra_status: DocumentStatus.PUBLISHED })
    ).toBe(true)
  })

  it("writes the row of a draft in a collection with drafts", () => {
    expect(isSavedToRow(true, { mostra_status: DocumentStatus.DRAFT })).toBe(
      true
    )
  })

  it("writes the row of a document not stored yet", () => {
    expect(isSavedToRow(true, undefined)).toBe(true)
  })

  it("leaves the row of a published document with drafts alone", () => {
    expect(
      isSavedToRow(true, { mostra_status: DocumentStatus.PUBLISHED })
    ).toBe(false)
  })
})
