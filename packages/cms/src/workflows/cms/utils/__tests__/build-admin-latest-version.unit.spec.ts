import type { CmsVersionRecord } from "../../types/version-record"
import { buildAdminLatestVersion } from "../build-admin-latest-version"
import { DocumentStatus } from "../../../../lib/collection"
import { DocumentUpdateAction } from "../../../../lib/document"

const VERSION: CmsVersionRecord = {
  id: "cmsver_1",
  collection: "post",
  document_id: "tpost_1",
  locale: null,
  version: 3,
  status: DocumentStatus.DRAFT,
  change_type: DocumentUpdateAction.SAVE,
  restored_from: null,
  latest: true,
  changed_fields: ["title"],
  draft_fields: [],
  created_by: "user_1",
  created_at: "2026-12-23T10:00:00.000Z",
  snapshot: { title: "Soup" },
}

describe("buildAdminLatestVersion", () => {
  it("keeps what the Admin reads of the version", () => {
    expect(buildAdminLatestVersion(VERSION)).toEqual({
      id: "cmsver_1",
      version: 3,
      status: DocumentStatus.DRAFT,
      change_type: DocumentUpdateAction.SAVE,
      created_by: "user_1",
      created_at: "2026-12-23T10:00:00.000Z",
      snapshot: { title: "Soup" },
    })
  })

  it.each([null, undefined])("answers null for %s", (latest) => {
    expect(buildAdminLatestVersion(latest)).toBeNull()
  })
})
