import type { DocumentTranslations } from "../../../../lib/document"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { CmsVersionRecord } from "../../types/version-record"
import {
  type PrepareCmsDraftChangesInput,
  prepareCmsDraftChangesStep,
} from "../prepare-cms-draft-changes"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { DocumentStatus } from "../../../../lib/collection"
import { DocumentUpdateAction } from "../../../../lib/document"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds a German draft of the post.
 *
 * @param overrides - What differs from the draft.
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
  changed_fields: [],
  draft_fields: ["tpost_1.title", "tpost_1.notes"],
  created_by: null,
  created_at: "2026-12-23T10:00:00.000Z",
  snapshot: { tpost_1: { title: "Eintopf", notes: "Köcheln" } },
  ...overrides,
})

/**
 * Runs the step on the post's row with the given latest version.
 *
 * @param latest - The language's latest version.
 * @returns The draft's changes.
 */
const runStep = async (latest: CmsVersionRecord | undefined) => {
  const cmsService = buildTestCmsModule(buildTestConfig())
  const container = buildTestCmsContainer(cmsService)
  const invoke = prepareCmsDraftChangesStep as unknown as (
    stepInput: PrepareCmsDraftChangesInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentTranslations }>

  return (
    await invoke(
      {
        collection: "post",
        rows: [{ id: "tpost_1", reference: "test_post" }],
        latest_version: latest,
        localization: {
          default_locale: "en-US",
          store_locales: ["en-US", "de-DE"],
          translatable_fields: { test_post: ["title"] },
          hidden_fields: {},
        },
      },
      { container }
    )
  ).output
}

describe("prepareCmsDraftChangesStep", () => {
  it("picks the draft's fields that can still be translated", async () => {
    expect(await runStep(buildVersion())).toEqual({
      tpost_1: { title: "Eintopf" },
    })
  })

  it.each([
    [
      "a published latest version",
      buildVersion({ status: DocumentStatus.PUBLISHED }),
    ],
    ["no version", undefined],
  ])("picks no change for %s", async (_case, latest) => {
    expect(await runStep(latest)).toEqual({})
  })
})
