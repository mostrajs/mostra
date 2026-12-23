import type { CmsVersionRecord } from "../../types/version-record"
import { buildAdminDocumentLocale } from "../build-admin-document-locale"
import { DocumentStatus } from "../../../../lib/collection"
import { DocumentUpdateAction } from "../../../../lib/document"

/**
 * Builds a German version of the post.
 *
 * @param overrides - What differs from a draft.
 * @returns The version.
 */
const buildVersion = (
  overrides: Partial<CmsVersionRecord> = {}
): CmsVersionRecord => ({
  id: "cmsver_1",
  collection: "post",
  document_id: "tpost_1",
  locale: "de-DE",
  version: 2,
  status: DocumentStatus.DRAFT,
  change_type: DocumentUpdateAction.SAVE,
  restored_from: null,
  latest: true,
  changed_fields: ["tpost_1.title"],
  draft_fields: ["tpost_1.title"],
  created_by: "user_1",
  created_at: "2026-12-23T10:00:00.000Z",
  snapshot: { tpost_1: { title: "Suppe (Entwurf)" } },
  ...overrides,
})

const LIVE = { tpost_1: { id: "trans_1", translations: { title: "Suppe" } } }
const DRAFT = { tpost_1: { title: "Suppe (Entwurf)" } }

describe("buildAdminDocumentLocale", () => {
  it("answers the translations, the latest version, and whether the store answers the language", () => {
    const state = buildAdminDocumentLocale("de-DE", DRAFT, buildVersion(), LIVE)

    expect(state).toEqual({
      locale: "de-DE",
      translations: DRAFT,
      latest_version: {
        id: "cmsver_1",
        version: 2,
        status: DocumentStatus.DRAFT,
        change_type: DocumentUpdateAction.SAVE,
        created_by: "user_1",
        created_at: "2026-12-23T10:00:00.000Z",
        snapshot: DRAFT,
      },
      published: true,
    })
  })

  it("answers no version for a language with none", () => {
    const state = buildAdminDocumentLocale("de-DE", {}, undefined, LIVE)

    expect(state.latest_version).toBeNull()
  })

  it.each([
    ["no translation", {}],
    [
      "only empty fields",
      { tpost_1: { id: "trans_1", translations: { title: "" } } },
    ],
  ])("is not published with %s", (_case, live) => {
    expect(
      buildAdminDocumentLocale("de-DE", {}, undefined, live).published
    ).toBe(false)
  })
})
