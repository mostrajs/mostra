import type { RowReference } from "../../../../lib/document"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import {
  type PrepareCmsDocumentRowsInput,
  prepareCmsDocumentRowsStep,
} from "../prepare-cms-document-rows"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with the CMS module of the test config.
 *
 * @param input - The step's input.
 * @returns The rows.
 */
const runStep = async (input: PrepareCmsDocumentRowsInput) => {
  const cmsService = buildTestCmsModule(buildTestConfig())
  const container = {
    resolve: jest.fn((name: string) => {
      if (name === CMS_MODULE) {
        return cmsService
      }
      throw new Error(`Unexpected dependency: ${name}`)
    }),
  }
  const invoke = prepareCmsDocumentRowsStep as unknown as (
    stepInput: PrepareCmsDocumentRowsInput,
    context: { container: typeof container }
  ) => Promise<{ output: RowReference[] }>

  return (await invoke(input, { container })).output
}

describe("prepareCmsDocumentRowsStep", () => {
  it("names the document and its blocks by the models of the collection's registry", async () => {
    const rows = await runStep({
      collection: "post",
      document: {
        id: "tpost_1",
        sections: [{ id: "timgtxt_1", mostra_block_type: "image_text" }],
      },
    })

    expect(rows).toEqual([
      { id: "tpost_1", reference: "test_post" },
      { id: "timgtxt_1", reference: "test_image_text" },
    ])
  })
})
