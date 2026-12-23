import type { CmsVersionRecord } from "../../types/version-record"
import { pickDraftSnapshot } from "../pick-draft-snapshot"

/**
 * Builds a German version of the post.
 *
 * @param status - Its status.
 * @returns The version.
 */
const buildVersion = (status: "draft" | "published"): CmsVersionRecord => ({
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

describe("pickDraftSnapshot", () => {
  it("picks the snapshot of a draft", () => {
    expect(pickDraftSnapshot(buildVersion("draft"))).toEqual({
      tpost_1: { title: "Suppe" },
    })
  })

  it.each([
    ["a published version", buildVersion("published")],
    ["no version", undefined],
  ])("picks nothing for %s", (_case, latest) => {
    expect(pickDraftSnapshot(latest)).toBeNull()
  })
})
