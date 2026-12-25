import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsWriteInput,
  prepareCmsWriteStep,
} from "../prepare-cms-write"
import type { DocumentWrite } from "../../../../lib/document/admin-shared/types/document-write"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a prepared post.
 *
 * @param input - The prepared document, for an edit the stored one, and a collection other than the
 * posts; a new post by `user_1` by default.
 * @returns The step's output.
 */
const runStep = async (
  input: Omit<PrepareCmsWriteInput, "collection"> & { collection?: string } = {
    document: {
      field_values: { title: "Soup", notes: "Simmer" },
      areas: {},
      mostra_created_by: "user_1",
      mostra_updated_by: "user_1",
    },
  }
): Promise<DocumentWrite> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsWriteStep as unknown as (
    stepInput: PrepareCmsWriteInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentWrite }>

  return (await invoke({ collection: "post", ...input }, { container })).output
}

describe("prepareCmsWriteStep", () => {
  it("creates the document's row with its values and authorship", async () => {
    const write = await runStep()

    expect(write).toEqual({
      create: [
        {
          serviceKey: "TestPost",
          rows: [
            {
              id: expect.stringMatching(/^tpost_/),
              title: "Soup",
              notes: "Simmer",
              mostra_created_by: "user_1",
              mostra_updated_by: "user_1",
            },
          ],
        },
      ],
      update: [],
      delete: [],
    })
  })

  it("leaves the status to the column's default", async () => {
    const [row] = (await runStep()).create[0].rows

    expect(row).not.toHaveProperty("mostra_status")
  })

  it("publishes a new document of a collection without drafts", async () => {
    const [row] = (
      await runStep({
        collection: "post_tag",
        document: {
          field_values: { name: "Spicy", description: "Hot" },
          areas: {},
          mostra_created_by: "user_1",
          mostra_updated_by: "user_1",
        },
      })
    ).create[0].rows

    expect(row).toMatchObject({
      id: expect.stringMatching(/^tptag_/),
      mostra_status: "published",
      mostra_published_at: expect.any(Date),
    })
  })

  it("publishes a draft row of a collection without drafts at its next save", async () => {
    const [row] = (
      await runStep({
        collection: "post_tag",
        document: {
          field_values: { name: "Mild" },
          areas: {},
          mostra_updated_by: "user_1",
        },
        stored: { id: "tptag_1", name: "Spicy", mostra_status: "draft" },
      })
    ).update[0].rows

    expect(row).toMatchObject({
      id: "tptag_1",
      name: "Mild",
      mostra_status: "published",
      mostra_published_at: expect.any(Date),
    })
  })

  it("keeps a published document's status and publish time without drafts", async () => {
    const [row] = (
      await runStep({
        collection: "post_tag",
        document: {
          field_values: { name: "Mild" },
          areas: {},
          mostra_updated_by: "user_1",
        },
        stored: { id: "tptag_1", name: "Spicy", mostra_status: "published" },
      })
    ).update[0].rows

    expect(row).not.toHaveProperty("mostra_status")
    expect(row).not.toHaveProperty("mostra_published_at")
  })

  it("updates an edited document's values and editor, and creates nothing", async () => {
    const write = await runStep({
      stored: { id: "tpost_1", title: "Soup", notes: "Simmer" },
      document: {
        field_values: { notes: null },
        areas: {},
        mostra_updated_by: "user_2",
      },
    })

    expect(write).toEqual({
      create: [],
      update: [
        {
          serviceKey: "TestPost",
          rows: [
            {
              id: "tpost_1",
              notes: null,
              mostra_updated_by: "user_2",
              updated_at: expect.any(Date),
            },
          ],
        },
      ],
      delete: [],
    })
  })

  it("moves the update time of a document whose blocks alone are saved", async () => {
    const [row] = (
      await runStep({
        collection: "footer",
        stored: {
          id: "tfoot_1",
          title: "Help",
          mostra_status: "published",
          mostra_updated_by: "user_1",
        },
        document: {
          field_values: {},
          areas: { columns: [{ mostra_block_type: "card", title: "Returns" }] },
          mostra_updated_by: "user_1",
        },
      })
    ).update[0].rows

    expect(row).toEqual({
      id: "tfoot_1",
      mostra_updated_by: "user_1",
      updated_at: expect.any(Date),
    })
  })
})
