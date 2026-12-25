import { DocumentStatus } from "../../../../lib/collection"
import type { CmsVersionRecord } from "../../types/version-record"
import { listDraftFields } from "../list-draft-fields"
import { DocumentUpdateAction } from "../../../../lib/document"

/**
 * Builds a German version of the post.
 *
 * @param status - Its status.
 * @returns The version.
 */
const buildVersion = (status: DocumentStatus): CmsVersionRecord => ({
  id: "cmsver_1",
  collection: "post",
  document_id: "tpost_1",
  locale: "de-DE",
  version: 2,
  status,
  change_type: DocumentUpdateAction.SAVE,
  restored_from: null,
  latest: true,
  changed_fields: [],
  created_by: null,
  created_at: "2026-12-23T10:00:00.000Z",
  draft_fields: ["tpost_1.title"],
})

describe("listDraftFields", () => {
  it("lists the fields of a draft", () => {
    expect(listDraftFields(buildVersion(DocumentStatus.DRAFT))).toEqual([
      "tpost_1.title",
    ])
  })

  it.each([
    ["a published version", buildVersion(DocumentStatus.PUBLISHED)],
    ["no version", undefined],
  ])("lists none for %s", (_case, latest) => {
    expect(listDraftFields(latest)).toEqual([])
  })
})
