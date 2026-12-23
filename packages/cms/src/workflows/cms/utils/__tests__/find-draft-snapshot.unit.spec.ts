import type { DocumentStatus } from "../../../../lib/document"
import type { CmsVersionRecord } from "../../types/version-record"
import { findDraftSnapshot } from "../find-draft-snapshot"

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
  draft_fields: [],
  created_by: null,
  created_at: "2026-12-23T10:00:00.000Z",
  snapshot: { tpost_1: { title: "Suppe" } },
})

describe("findDraftSnapshot", () => {
  it("finds the snapshot of a draft", () => {
    expect(findDraftSnapshot(buildVersion("draft"))).toEqual({
      tpost_1: { title: "Suppe" },
    })
  })

  it.each([
    ["a published version", buildVersion("published")],
    ["no version", undefined],
  ])("finds nothing for %s", (_case, latest) => {
    expect(findDraftSnapshot(latest)).toBeNull()
  })
})
