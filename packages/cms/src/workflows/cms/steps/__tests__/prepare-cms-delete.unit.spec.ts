import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsDeleteInput,
  prepareCmsDeleteStep,
} from "../prepare-cms-delete"
import type { DocumentWrite } from "../../../../lib/document/admin-shared/types/document-write"
import type { DocumentRow } from "../../types/document"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

describe("prepareCmsDeleteStep", () => {
  it("soft-deletes the document's row, and creates and updates nothing", async () => {
    const container = {
      resolve: jest.fn((registrationName: string) => {
        if (registrationName === CMS_MODULE) {
          return buildTestCmsModule(buildTestConfig())
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }),
    }
    const invoke = prepareCmsDeleteStep as unknown as (
      stepInput: PrepareCmsDeleteInput,
      context: { container: typeof container }
    ) => Promise<{ output: DocumentWrite }>
    const stored = { id: "trec_1", mostra_status: "published" } as DocumentRow

    const { output } = await invoke(
      { collection: "recipe", stored },
      { container }
    )

    expect(output).toEqual({
      create: [],
      update: [],
      delete: [{ key: "TestRecipe", ids: ["trec_1"] }],
    })
  })
})
