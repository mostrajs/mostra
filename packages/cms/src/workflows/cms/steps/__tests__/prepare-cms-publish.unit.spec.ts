import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsPublishInput,
  prepareCmsPublishStep,
} from "../prepare-cms-publish"
import type { DocumentWrite } from "../../../../lib/document/admin-shared/types/document-write"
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
 * Builds a rich text document of one paragraph, as the body of an image with text holds it.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
const buildRichText = (text: string) => ({
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text }] }],
  },
})

/**
 * Runs the step on a stored post.
 *
 * @param status - The post's status.
 * @param content - The latest version's content, empty without a version.
 * @param areas - Its areas as `get-cms-document` reads them: the area rows and each area by its name.
 * @returns The step's output.
 */
const runStep = async (
  status: DocumentRow["mostra_status"],
  content: Record<string, unknown> = {},
  areas: Record<string, unknown> = {}
): Promise<DocumentWrite> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsPublishStep as unknown as (
    stepInput: PrepareCmsPublishInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentWrite }>
  const stored: DocumentRow = {
    id: "tpost_1",
    mostra_status: status,
    updated_at: "2026-11-09T10:00:00.000Z",
    title: "Soup",
    ...areas,
  }

  return (
    await invoke(
      {
        collection: "post",
        stored,
        content,
      },
      { container }
    )
  ).output
}

describe("prepareCmsPublishStep", () => {
  it("updates a draft's status to published, with the time of the publish", async () => {
    const before = Date.now()

    const write = await runStep(DocumentStatus.DRAFT)

    expect(write).toEqual({
      create: [],
      delete: [],
      update: [
        {
          serviceKey: "TestPost",
          rows: [
            {
              id: "tpost_1",
              mostra_status: DocumentStatus.PUBLISHED,
              mostra_published_at: expect.any(Date),
            },
          ],
        },
      ],
    })
    expect(
      (write.update[0].rows[0].mostra_published_at as Date).getTime()
    ).toBeGreaterThanOrEqual(before)
  })

  it("writes the latest draft's content with the status", async () => {
    const write = await runStep(DocumentStatus.PUBLISHED, {
      title: "Bean stew",
    })

    expect(write.update[0].rows[0]).toEqual({
      id: "tpost_1",
      title: "Bean stew",
      mostra_status: DocumentStatus.PUBLISHED,
      mostra_published_at: expect.any(Date),
    })
  })

  it("keeps the project's own status apart from the plugin's", async () => {
    const write = await runStep(DocumentStatus.DRAFT, {
      title: "Bean stew",
      status: DocumentStatus.DRAFT,
    })

    expect(write.update[0].rows[0]).toEqual({
      id: "tpost_1",
      title: "Bean stew",
      status: DocumentStatus.DRAFT,
      mostra_status: DocumentStatus.PUBLISHED,
      mostra_published_at: expect.any(Date),
    })
  })

  it("writes the draft's areas: a kept block updated, a new one created, a removed one deleted", async () => {
    const write = await runStep(
      DocumentStatus.PUBLISHED,
      {
        title: "Soup",
        sections: [
          { mostra_block_type: "image_text", body: buildRichText("New") },
          { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
        ],
      },
      {
        mostra_areas: [
          {
            id: "tarea_1",
            mostra_name: "sections",
            mostra_parent_id: null,
            card_grids: [
              {
                id: "tcgrid_1",
                title: "Chop",
                mostra_rank: 0,
                mostra_area_id: "tarea_1",
              },
              {
                id: "tcgrid_2",
                title: "Cook",
                mostra_rank: 1,
                mostra_area_id: "tarea_1",
              },
            ],
            image_texts: [],
          },
        ],
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            mostra_rank: 0,
          },
          {
            id: "tcgrid_2",
            mostra_block_type: "card_grid",
            title: "Cook",
            mostra_rank: 1,
          },
        ],
      }
    )

    expect(write.create).toEqual([
      {
        serviceKey: "TestImageText",
        rows: [
          {
            id: expect.stringMatching(/^timgtx_/),
            body: JSON.stringify(buildRichText("New")),
            mostra_rank: 0,
            mostra_area_id: "tarea_1",
          },
        ],
      },
    ])
    expect(write.update).toEqual([
      {
        serviceKey: "TestPost",
        rows: [
          {
            id: "tpost_1",
            title: "Soup",
            mostra_status: DocumentStatus.PUBLISHED,
            mostra_published_at: expect.any(Date),
          },
        ],
      },
      {
        serviceKey: "TestCardGrid",
        rows: [
          {
            id: "tcgrid_1",
            title: "Chop",
            mostra_rank: 1,
            mostra_area_id: "tarea_1",
          },
        ],
      },
    ])
    expect(write.delete).toEqual([
      { serviceKey: "TestCardGrid", ids: ["tcgrid_2"] },
    ])
  })
})
