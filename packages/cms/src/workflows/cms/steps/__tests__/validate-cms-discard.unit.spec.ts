import {
  type ValidateCmsDiscardInput,
  validateCmsDiscardStep,
} from "../validate-cms-discard"
import type { DocumentRow } from "../../types/document"
import type { CmsVersionRecord } from "../../types/version-record"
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
 * Builds a stored post.
 *
 * @param status - Its status.
 * @returns The post.
 */
const buildStored = (status: DocumentRow["mostra_status"]): DocumentRow => ({
  id: "tpost_1",
  mostra_status: status,
  updated_at: "2026-11-09T10:00:00.000Z",
})

/**
 * Builds a version of the post.
 *
 * @param overrides - What differs from its first published version.
 * @returns The version.
 */
const buildVersion = (
  overrides: Partial<CmsVersionRecord> = {}
): CmsVersionRecord => ({
  id: "ver_1",
  collection: "post",
  document_id: "tpost_1",
  locale: null,
  version: 1,
  status: DocumentStatus.PUBLISHED,
  change_type: DocumentUpdateAction.PUBLISH,
  restored_from: null,
  latest: false,
  changed_fields: [],
  draft_fields: [],
  created_by: "user_1",
  created_at: "2026-11-09T10:00:00.000Z",
  ...overrides,
})

/**
 * Runs the step.
 *
 * @param input - The stored document and its versions.
 * @returns The step's output.
 */
const runStep = async (
  input: ValidateCmsDiscardInput
): Promise<CmsVersionRecord> => {
  const invoke = validateCmsDiscardStep as unknown as (
    stepInput: ValidateCmsDiscardInput
  ) => Promise<{ output: CmsVersionRecord }>

  return (await invoke(input)).output
}

const draft = buildVersion({
  id: "ver_2",
  version: 2,
  status: DocumentStatus.DRAFT,
  change_type: DocumentUpdateAction.SAVE,
  latest: true,
})

describe("validateCmsDiscardStep", () => {
  it("returns the newest published version of a document with a draft over it", async () => {
    const published = buildVersion()

    expect(
      await runStep({
        stored: buildStored(DocumentStatus.PUBLISHED),
        latest_version: draft,
        published_version: published,
      })
    ).toEqual(published)
  })

  it.each([
    ["is not published", buildStored(DocumentStatus.DRAFT), draft],
    [
      "has a published version as its latest",
      buildStored(DocumentStatus.PUBLISHED),
      buildVersion({ latest: true }),
    ],
    ["has no version", buildStored(DocumentStatus.PUBLISHED), undefined],
  ])(
    "refuses a document that %s, as it has nothing to discard",
    async (_case, stored, latest) => {
      await expect(
        runStep({
          stored,
          latest_version: latest,
          published_version: buildVersion(),
        })
      ).rejects.toMatchObject({
        type: "not_allowed",
        message: 'Document "tpost_1" has no unpublished changes to discard',
      })
    }
  )

  it("refuses a document published before versions, which has none to return to", async () => {
    await expect(
      runStep({
        stored: buildStored(DocumentStatus.PUBLISHED),
        latest_version: draft,
      })
    ).rejects.toMatchObject({
      type: "not_allowed",
      message: 'Document "tpost_1" has no published version to return to',
    })
  })
})
