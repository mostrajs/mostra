import type { CmsVersionRecord } from "../../types/version-record"
import { pickVersionStamp } from "../pick-version-stamp"

describe("pickVersionStamp", () => {
  it("keeps the number, the status and the author, without the snapshot", () => {
    const version: CmsVersionRecord = {
      id: "cmsver_3",
      collection: "post",
      document_id: "tpost_1",
      locale: null,
      version: 3,
      status: "draft",
      change_type: "save",
      restored_from: null,
      latest: true,
      changed_fields: ["title"],
      draft_fields: [],
      created_by: "user_1",
      created_at: "2026-12-21T00:00:00.000Z",
      snapshot: { title: "Soup" },
    }

    expect(pickVersionStamp(version)).toEqual({
      version: 3,
      status: "draft",
      created_by: "user_1",
    })
  })

  it("answers nothing without a version", () => {
    expect(pickVersionStamp(undefined)).toBeUndefined()
  })
})
