import { hasUnpublishedChanges } from "../has-unpublished-changes"
import type { DocumentRow } from "../../types/document"
import { DocumentStatus } from "../../../../lib/collection"

/**
 * Builds a post's row.
 *
 * @param status - Its status.
 * @returns The row.
 */
const buildRow = (status: DocumentRow["mostra_status"]): DocumentRow => ({
  id: "tpost_1",
  mostra_status: status,
  updated_at: "2026-11-09T10:00:00.000Z",
})

describe("hasUnpublishedChanges", () => {
  it("answers yes for a published row whose latest version is a draft", () => {
    expect(
      hasUnpublishedChanges(buildRow(DocumentStatus.PUBLISHED), {
        status: DocumentStatus.DRAFT,
      })
    ).toBe(true)
  })

  it("answers no for a published row whose latest version is published", () => {
    expect(
      hasUnpublishedChanges(buildRow(DocumentStatus.PUBLISHED), {
        status: DocumentStatus.PUBLISHED,
      })
    ).toBe(false)
  })

  it("answers no for a draft row, and for a row without versions", () => {
    expect(
      hasUnpublishedChanges(buildRow(DocumentStatus.DRAFT), {
        status: DocumentStatus.DRAFT,
      })
    ).toBe(false)
    expect(
      hasUnpublishedChanges(buildRow(DocumentStatus.PUBLISHED), null)
    ).toBe(false)
  })
})
