import { buildAdminDocumentRead } from "../build-admin-document-read"
import { listAdminReadDocuments } from "../list-admin-read-documents"
import type { CmsVersionRecord } from "../../types/version-record"
import { DocumentStatus } from "../../../../lib/collection"

describe("listAdminReadDocuments", () => {
  const read = buildAdminDocumentRead(
    {
      id: "tpost_1",
      mostra_status: DocumentStatus.PUBLISHED,
      updated_at: "2026-11-09T10:00:00.000Z",
    },
    {
      id: "cmsver_1",
      status: DocumentStatus.DRAFT,
      snapshot: { title: "Soup" },
    } as unknown as CmsVersionRecord
  )

  it("lists the row and the snapshot as the documents to read media for", () => {
    expect(listAdminReadDocuments(read)).toEqual([
      read.document,
      read.latest_version!.snapshot,
    ])
  })

  it("lists the row alone for a document without versions", () => {
    const rowRead = buildAdminDocumentRead({
      id: "tpost_1",
      mostra_status: DocumentStatus.DRAFT,
      updated_at: "2026-11-09T10:00:00.000Z",
    })

    expect(listAdminReadDocuments(rowRead)).toEqual([rowRead.document])
  })
})
