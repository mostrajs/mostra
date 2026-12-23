import { isPublishedRow } from "../is-published-row"
import { DocumentStatus } from "../../../../collection"

describe("isPublishedRow", () => {
  it("answers yes for a published row", () => {
    expect(isPublishedRow({ mostra_status: DocumentStatus.PUBLISHED })).toBe(
      true
    )
  })

  it("answers no for a draft row", () => {
    expect(isPublishedRow({ mostra_status: DocumentStatus.DRAFT })).toBe(false)
  })

  it("answers no for a document not stored yet", () => {
    expect(isPublishedRow(undefined)).toBe(false)
  })
})
