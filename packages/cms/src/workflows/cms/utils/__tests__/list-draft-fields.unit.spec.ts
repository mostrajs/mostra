import type { DocumentStatus } from "../../../../lib/document"
import type { CmsVersionRecord } from "../../types/version-record"
import { listDraftFields } from "../list-draft-fields"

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
  change_type: "save",
  restored_from: null,
  latest: true,
  changed_fields: [],
  created_by: null,
  created_at: "2026-12-23T10:00:00.000Z",
  draft_fields: ["tpost_1.title"],
})

describe("listDraftFields", () => {
  it("lists the fields of a draft", () => {
    expect(listDraftFields(buildVersion("draft"))).toEqual(["tpost_1.title"])
  })

  it.each([
    ["a published version", buildVersion("published")],
    ["no version", undefined],
  ])("lists none for %s", (_case, latest) => {
    expect(listDraftFields(latest)).toEqual([])
  })
})
