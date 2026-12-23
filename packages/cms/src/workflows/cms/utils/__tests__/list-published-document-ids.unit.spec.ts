import type { DocumentRow } from "../../types/document"
import { listPublishedDocumentIds } from "../list-published-document-ids"
import { DocumentStatus } from "../../../../lib/collection"

/**
 * Builds a document row of a status.
 *
 * @param id - The document's id.
 * @param status - Its status.
 * @returns The row.
 */
const buildRow = (
  id: string,
  status: DocumentRow["mostra_status"]
): DocumentRow => ({
  id,
  mostra_status: status,
  updated_at: "2026-12-21T00:00:00.000Z",
})

describe("listPublishedDocumentIds", () => {
  it("lists the published documents in the page's order", () => {
    const documents = [
      buildRow("doc_1", DocumentStatus.PUBLISHED),
      buildRow("doc_2", DocumentStatus.DRAFT),
      buildRow("doc_3", DocumentStatus.PUBLISHED),
    ]

    expect(listPublishedDocumentIds(documents)).toEqual(["doc_1", "doc_3"])
  })

  it("lists none for a page of drafts or an empty page", () => {
    expect(
      listPublishedDocumentIds([buildRow("doc_1", DocumentStatus.DRAFT)])
    ).toEqual([])
    expect(listPublishedDocumentIds([])).toEqual([])
  })
})
