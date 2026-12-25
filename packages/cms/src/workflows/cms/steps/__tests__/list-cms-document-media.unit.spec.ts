import { Modules } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ListCmsDocumentMediaInput,
  listCmsDocumentMediaStep,
} from "../list-cms-document-media"
import type { DocumentRead } from "../../../../lib/document/types/document-read"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on the post collection, over a File Module stub that knows every key.
 *
 * @param documents - The documents whose media are read.
 * @returns The step's output and the stub's `retrieveFile`.
 */
const runStep = async (documents: ListCmsDocumentMediaInput["documents"]) => {
  const retrieveFile = jest.fn(async (id: string) => ({
    id,
    url: `http://localhost/static/${id}`,
  }))
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [Modules.FILE]: { retrieveFile },
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsDocumentMediaStep as unknown as (
    input: ListCmsDocumentMediaInput,
    context: { container: typeof container }
  ) => Promise<{ output: DocumentRead }>

  const { output } = await invoke(
    { collection: "post", documents },
    { container }
  )

  return { output, retrieveFile }
}

describe("listCmsDocumentMediaStep", () => {
  it("reads the records of the documents' and their blocks' media fields", async () => {
    const { output, retrieveFile } = await runStep([
      {
        cover: "cover.jpg",
        gallery: ["a.png", "cover.jpg"],
        sections: [
          { mostra_block_type: "image_text", image: "image-text.jpg" },
        ],
      },
    ])

    expect(retrieveFile.mock.calls.map(([id]) => id)).toEqual([
      "cover.jpg",
      "a.png",
      "image-text.jpg",
    ])
    expect(output.records.id.map(({ id }) => id)).toEqual([
      "cover.jpg",
      "a.png",
      "image-text.jpg",
    ])
    expect(output.records.url).toEqual([])
    expect(output.placement.mediaFields.map(({ name }) => name)).toEqual([
      "cover",
      "gallery",
    ])
  })

  it("reads the record of a media field in a block inside a card grid's items", async () => {
    const { output } = await runStep([
      {
        sections: [
          {
            mostra_block_type: "card_grid",
            items: [
              {
                mostra_block_type: "card_grid",
                items: [{ mostra_block_type: "image_text", image: "deep.jpg" }],
              },
            ],
          },
        ],
      },
    ])

    expect(output.records.id.map(({ id }) => id)).toEqual(["deep.jpg"])
  })

  it("reads the records of the related documents' media fields, and hands on where they hold media", async () => {
    const { output } = await runStep([
      {
        related_post: { id: "tpost_2", cover: "related.jpg" },
        related_by: [{ id: "tpost_3", gallery: ["by.png"] }],
      },
      { related_post: null, related_by: [] },
    ])

    expect(output.records.id.map(({ id }) => id)).toEqual([
      "related.jpg",
      "by.png",
    ])
    expect(
      output.relationPlacements?.related_post.mediaFields.map(
        ({ name }) => name
      )
    ).toEqual(["cover", "gallery"])
  })

  it("makes no call for documents without media values", async () => {
    const { output, retrieveFile } = await runStep([
      { title: "Soup", cover: null, sections: [] },
    ])

    expect(retrieveFile).not.toHaveBeenCalled()
    expect(output.records).toEqual({ id: [], url: [] })
  })
})
