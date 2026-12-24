import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { buildReadPlacement } from "../../../../lib/document/read-document/build-read-placement"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsStoreDocumentsInput,
  prepareCmsStoreDocumentsStep,
} from "../prepare-cms-store-documents"
import type { DocumentRead } from "../../../../lib/document/types/document-read"
import type { StoreDocument } from "../../types/store-document"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

const registry = prepareRegistry(buildTestConfig())

const media: DocumentRead = {
  placement: buildReadPlacement(registry, registry.collections.post),
  records: { id: [], url: [] },
}

/**
 * Runs the step.
 *
 * @param documents - The documents read.
 * @param logger - The logger.
 * @param input - The rest of the step's input: the route, and the fields.
 * @returns The step's output.
 */
const runStep = async (
  documents: Record<string, unknown>[],
  logger = { warn: jest.fn() },
  input: Pick<PrepareCmsStoreDocumentsInput, "route" | "fields"> = {
    route: "list",
  }
): Promise<StoreDocument[]> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [ContainerRegistrationKeys.LOGGER]: logger,
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsStoreDocumentsStep as unknown as (
    stepInput: PrepareCmsStoreDocumentsInput,
    context: { container: typeof container }
  ) => Promise<{ output: StoreDocument[] }>

  return (
    await invoke(
      { collection: "post", documents, media_read: media, ...input },
      { container }
    )
  ).output
}

describe("prepareCmsStoreDocumentsStep", () => {
  it("answers each document with the list's defaults when no fields are given, in order", async () => {
    const documents = await runStep([
      {
        id: "tpost_1",
        mostra_status: "published",
        title: "Soup",
        notes: "Hot",
      },
      {
        id: "tpost_2",
        mostra_status: "published",
        title: "Stew",
        notes: "Slow",
      },
    ])

    expect(documents).toEqual([
      { id: "tpost_1", mostra_status: "published", title: "Soup" },
      { id: "tpost_2", mostra_status: "published", title: "Stew" },
    ])
  })

  it("answers only the fields given", async () => {
    const documents = await runStep(
      [{ id: "tpost_1", title: "Soup", slug: "soup" }],
      undefined,
      { route: "retrieve", fields: ["slug"] }
    )

    expect(documents).toEqual([{ id: "tpost_1", slug: "soup" }])
  })

  it("logs once per document the blocks it left out, naming them", async () => {
    const logger = { warn: jest.fn() }

    await runStep(
      [
        {
          id: "tpost_1",
          sections: [
            {
              id: "tcgrid_1",
              mostra_block_type: "card_grid",
              mostra_allowed: false,
            },
            {
              id: "timgtx_1",
              mostra_block_type: "image_text",
              mostra_allowed: false,
            },
          ],
        },
        {
          id: "tpost_2",
          sections: [{ id: "tcgrid_2", mostra_block_type: "card_grid" }],
        },
      ],
      logger
    )

    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('"tpost_1" of "post"')
    )
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("tcgrid_1, timgtx_1")
    )
  })
})
