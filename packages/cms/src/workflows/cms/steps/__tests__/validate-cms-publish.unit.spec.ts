import {
  type ValidateCmsPublishInput,
  validateCmsPublishStep,
} from "../validate-cms-publish"
import type { DocumentRow } from "../../types/document"
import type { CmsVersionRecord } from "../../types/version-record"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a stored recipe.
 *
 * @param status - The recipe's status.
 * @param latestStatus - The status of its latest version, or nothing for a recipe without versions.
 * @returns The step's output.
 */
const runStep = async (
  status: DocumentRow["mostra_status"],
  latestStatus?: CmsVersionRecord["status"]
): Promise<void> => {
  const invoke = validateCmsPublishStep as unknown as (
    stepInput: ValidateCmsPublishInput
  ) => Promise<{ output: void }>
  const stored: DocumentRow = {
    id: "trec_1",
    mostra_status: status,
    updated_at: "2026-11-09T10:00:00.000Z",
  }
  const latest = latestStatus && ({ status: latestStatus } as CmsVersionRecord)

  return (await invoke({ stored, latest })).output
}

describe("validateCmsPublishStep", () => {
  it.each([
    ["a draft without versions", "draft", undefined],
    ["a draft with a draft version", "draft", "draft"],
    ["an unpublished document published before", "draft", "published"],
    ["a published document with a draft over it", "published", "draft"],
  ] as const)("lets %s through", async (_case, status, latestStatus) => {
    await expect(runStep(status, latestStatus)).resolves.toBeUndefined()
  })

  it.each([
    ["has no versions", undefined],
    ["has a published version as its latest", "published"],
  ] as const)(
    "refuses a published document that %s",
    async (_case, latestStatus) => {
      await expect(runStep("published", latestStatus)).rejects.toMatchObject({
        type: "not_allowed",
        message: 'Document "trec_1" is already published',
      })
    }
  )
})
