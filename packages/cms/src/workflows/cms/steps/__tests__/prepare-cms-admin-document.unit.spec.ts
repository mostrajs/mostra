import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { buildMediaFile } from "../../../../lib/__tests__/utils/build-media-file"
import { buildRichText } from "../../../../lib/__tests__/utils/build-rich-text"
import { DocumentStatus } from "../../../../lib/collection"
import type { AdminDocumentRead } from "../../types/admin-document"
import {
  type PrepareCmsAdminDocumentInput,
  prepareCmsAdminDocumentStep,
} from "../prepare-cms-admin-document"
import { buildTestCmsContainer } from "./utils/build-test-cms-container"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a post, with its input copied as JSON, as Medusa hands it from step to step.
 *
 * @param read - The post's row and latest version.
 * @returns The step's output.
 */
const runStep = async (read: AdminDocumentRead): Promise<AdminDocumentRead> => {
  const container = buildTestCmsContainer(buildTestCmsModule(buildTestConfig()))
  const input: PrepareCmsAdminDocumentInput = {
    collection: "post",
    read,
    media_read: { id: [buildMediaFile("cover.jpg")], url: [] },
  }
  const invoke = prepareCmsAdminDocumentStep as unknown as (
    stepInput: PrepareCmsAdminDocumentInput,
    context: { container: typeof container }
  ) => Promise<{ output: AdminDocumentRead }>
  const { output } = await invoke(JSON.parse(JSON.stringify(input)), {
    container,
  })

  return output
}

/** A post's row, with the rich text of the post and of its block as their columns store it. */
const DOCUMENT = {
  id: "tpost_1",
  mostra_status: DocumentStatus.DRAFT,
  updated_at: "2026-11-09T10:00:00.000Z",
  cover: "cover.jpg",
  body: JSON.stringify(buildRichText("Warm")),
  sections: [
    {
      id: "timgtx_1",
      mostra_block_type: "image_text",
      mostra_rank: 0,
      mostra_area_id: "tarea_1",
      body: "Hot\nPan",
    },
  ],
}

describe("prepareCmsAdminDocumentStep", () => {
  it("puts the media records and the rich text documents in the row, of its blocks too", async () => {
    const { document, latest_version } = await runStep({
      document: DOCUMENT,
      latest_version: null,
    } as unknown as AdminDocumentRead)

    expect(document).toEqual({
      ...DOCUMENT,
      cover: buildMediaFile("cover.jpg"),
      body: buildRichText("Warm"),
      sections: [
        {
          id: "timgtx_1",
          mostra_block_type: "image_text",
          body: buildRichText("Hot\nPan"),
        },
      ],
    })
    expect(latest_version).toBeNull()
  })

  it("puts them in the snapshot of the latest version", async () => {
    const { latest_version } = await runStep({
      document: DOCUMENT,
      latest_version: {
        version: 2,
        snapshot: { cover: "cover.jpg", body: buildRichText("Cold") },
      },
    } as unknown as AdminDocumentRead)

    expect(latest_version).toEqual({
      version: 2,
      snapshot: {
        cover: buildMediaFile("cover.jpg"),
        body: buildRichText("Cold"),
      },
    })
  })
})
