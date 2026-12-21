import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsUnpublishInput,
  prepareCmsUnpublishStep,
} from "../prepare-cms-unpublish"
import type { DocumentWrite } from "../../../../lib/document/admin-shared/types/document-write"
import type { DocumentRow } from "../../types/document"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a published post.
 *
 * @returns The step's output.
 */
const runStep = async (): Promise<DocumentWrite> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsUnpublishStep as unknown as (
    stepInput: PrepareCmsUnpublishInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentWrite }>
  const stored: DocumentRow = {
    id: "tpost_1",
    mostra_status: "published",
    updated_at: "2026-11-09T10:00:00.000Z",
    title: "Soup",
  }

  return (await invoke({ collection: "post", stored }, { container })).output
}

describe("prepareCmsUnpublishStep", () => {
  it("updates a published document back to a draft, its publish time cleared", async () => {
    expect(await runStep()).toEqual({
      create: [],
      delete: [],
      update: [
        {
          key: "TestPost",
          rows: [
            {
              id: "tpost_1",
              mostra_status: "draft",
              mostra_published_at: null,
            },
          ],
        },
      ],
    })
  })
})
