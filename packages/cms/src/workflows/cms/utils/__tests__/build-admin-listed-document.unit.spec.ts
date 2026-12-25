import { buildAdminListedDocument } from "../build-admin-listed-document"
import type { DocumentRow } from "../../types/document"
import type { CmsVersionRecord } from "../../types/version-record"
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
  title: "Soup",
})

/**
 * Builds a latest version.
 *
 * @param status - Its status.
 * @returns The version, with a snapshot holding another title.
 */
const buildVersion = (status: CmsVersionRecord["status"]) =>
  ({
    id: "cmsver_4",
    version: 4,
    status,
    snapshot: { title: "Bean stew" },
  }) as unknown as CmsVersionRecord

describe("buildAdminListedDocument", () => {
  const versions = [
    { document_id: "tpost_1", version: 5, status: DocumentStatus.DRAFT },
    { document_id: "tpost_1", version: 4, status: DocumentStatus.PUBLISHED },
  ] as unknown as CmsVersionRecord[]

  it("gives a published document the version the store serves, and its waiting draft", () => {
    expect(
      buildAdminListedDocument(
        buildRow(DocumentStatus.PUBLISHED),
        [versions[0]],
        [versions[1]]
      )
    ).toMatchObject({
      mostra_published_version: 4,
      mostra_has_unpublished_changes: true,
    })
  })

  it("gives a draft no published version, an unpublished one included", () => {
    expect(
      buildAdminListedDocument(
        buildRow(DocumentStatus.DRAFT),
        [versions[0]],
        [versions[1]]
      )
    ).toMatchObject({
      mostra_published_version: null,
      mostra_has_unpublished_changes: false,
    })
  })
})
