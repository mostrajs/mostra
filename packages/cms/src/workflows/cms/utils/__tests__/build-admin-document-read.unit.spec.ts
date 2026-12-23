import { buildAdminDocumentRead } from "../build-admin-document-read"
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

describe("buildAdminDocumentRead", () => {
  it("keeps the row and the latest version apart", () => {
    const read = buildAdminDocumentRead(
      buildRow(DocumentStatus.PUBLISHED),
      buildVersion(DocumentStatus.DRAFT)
    )

    expect(read).toEqual({
      document: {
        ...buildRow(DocumentStatus.PUBLISHED),
        mostra_has_unpublished_changes: true,
      },
      latest_version: {
        id: "cmsver_4",
        version: 4,
        status: DocumentStatus.DRAFT,
        snapshot: { title: "Bean stew" },
      },
    })
  })

  it("marks no unpublished changes on a draft, or under a published latest version", () => {
    expect(
      buildAdminDocumentRead(
        buildRow(DocumentStatus.DRAFT),
        buildVersion(DocumentStatus.DRAFT)
      ).document.mostra_has_unpublished_changes
    ).toBe(false)
    expect(
      buildAdminDocumentRead(
        buildRow(DocumentStatus.PUBLISHED),
        buildVersion(DocumentStatus.PUBLISHED)
      ).document.mostra_has_unpublished_changes
    ).toBe(false)
  })

  it("answers no latest version for a document saved before versions", () => {
    expect(
      buildAdminDocumentRead(buildRow(DocumentStatus.DRAFT)).latest_version
    ).toBeNull()
  })

  it("leaves out the area rows", () => {
    const row: DocumentRow = {
      ...buildRow(DocumentStatus.DRAFT),
      mostra_areas: [
        { id: "tarea_1", mostra_name: "sections", mostra_parent_id: null },
      ],
    }

    expect(buildAdminDocumentRead(row).document).toEqual({
      ...buildRow(DocumentStatus.DRAFT),
      mostra_has_unpublished_changes: false,
    })
  })
})
