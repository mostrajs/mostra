import {
  type ValidateCmsUnpublishInput,
  validateCmsUnpublishStep,
} from "../validate-cms-unpublish"
import type { DocumentRow } from "../../types/document"
import { DocumentStatus } from "../../../../lib/collection"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a stored post.
 *
 * @param status - The post's status.
 * @returns The step's output.
 */
const runStep = async (status: DocumentRow["mostra_status"]): Promise<void> => {
  const invoke = validateCmsUnpublishStep as unknown as (
    stepInput: ValidateCmsUnpublishInput
  ) => Promise<{ output: void }>
  const stored: DocumentRow = {
    id: "tpost_1",
    mostra_status: status,
    updated_at: "2026-11-09T10:00:00.000Z",
  }

  return (await invoke({ stored })).output
}

describe("validateCmsUnpublishStep", () => {
  it("lets a published document through", async () => {
    await expect(runStep(DocumentStatus.PUBLISHED)).resolves.toBeUndefined()
  })

  it("refuses a document that is not published", async () => {
    await expect(runStep(DocumentStatus.DRAFT)).rejects.toMatchObject({
      type: "not_allowed",
      message: 'Document "tpost_1" is not published',
    })
  })
})
