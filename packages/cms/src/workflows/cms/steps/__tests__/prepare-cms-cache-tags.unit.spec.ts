import { Modules } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsCacheTagsInput,
  prepareCmsCacheTagsStep,
} from "../prepare-cms-cache-tags"
import type { DocumentWrite } from "../../../../lib/document/admin-shared/types/document-write"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

type TaggedRows = { rows: { id: string }[] }

/**
 * Builds the Caching Module with the method the step calls. `computeTags` answers a tag per row, named
 * after its operation so a test can tell them apart, and the row's list tag, as Medusa's does.
 *
 * @returns The module.
 */
const createCaching = () => ({
  computeTags: jest.fn(
    async ({ rows }: TaggedRows, { operation }: { operation: string }) =>
      rows.flatMap(({ id }) => [`${operation}:${id}`, "Row:list:*"])
  ),
})

/**
 * Runs the step.
 *
 * @param write - The write the workflow makes.
 * @param caching - The Caching Module, or `undefined` for an app without one.
 * @param collection - The slug of the collection written.
 * @returns The tags the step decides.
 */
const runStep = async (
  write: DocumentWrite,
  caching: ReturnType<typeof createCaching> | undefined,
  collection = "post"
): Promise<string[]> => {
  const container = {
    resolve: jest.fn(
      (registrationName: string, options?: { allowUnregistered?: boolean }) => {
        if (registrationName === CMS_MODULE) {
          return buildTestCmsModule(buildTestConfig())
        }
        if (registrationName === Modules.CACHING) {
          if (!caching && !options?.allowUnregistered) {
            throw new Error("The Caching Module is not registered")
          }
          return caching
        }
        throw new Error(`Unexpected dependency: ${registrationName}`)
      }
    ),
  }
  const invoke = prepareCmsCacheTagsStep as unknown as (
    stepInput: PrepareCmsCacheTagsInput,
    context: { container: typeof container }
  ) => Promise<{ output: string[] }>

  return (await invoke({ collection, write }, { container })).output
}

describe("prepareCmsCacheTagsStep", () => {
  it("decides the tags of every row a write touched, by its operation, the collection's tag and the tags of the collections related to it", async () => {
    const caching = createCaching()

    const tags = await runStep(
      {
        create: [{ serviceKey: "TestCardGrid", rows: [{ id: "tcgrid_new" }] }],
        update: [
          { serviceKey: "TestPost", rows: [{ id: "tpost_1", title: "Soup" }] },
          { serviceKey: "TestImageText", rows: [{ id: "timgtx_1" }] },
        ],
        delete: [{ serviceKey: "TestCard", ids: ["tcard_1"] }],
      },
      caching
    )

    expect(caching.computeTags).toHaveBeenCalledWith(
      { rows: [{ id: "tcgrid_new" }] },
      { operation: "created" }
    )
    expect(caching.computeTags).toHaveBeenCalledWith(
      { rows: [{ id: "tpost_1" }, { id: "timgtx_1" }] },
      { operation: "updated" }
    )
    expect(caching.computeTags).toHaveBeenCalledWith(
      { rows: [{ id: "tcard_1" }] },
      { operation: "deleted" }
    )
    expect(tags.sort()).toEqual(
      [
        "created:tcgrid_new",
        "updated:tpost_1",
        "updated:timgtx_1",
        "deleted:tcard_1",
        "Row:list:*",
        "TestPost:list:*",
        "TestPostTag:list:*",
        "TestSiteSettings:list:*",
        "TestPostAuthor:list:*",
      ].sort()
    )
  })

  it("adds the tag of a collection whose relation points at the one written", async () => {
    const caching = createCaching()

    const tags = await runStep(
      {
        create: [],
        update: [{ serviceKey: "TestPostTag", rows: [{ id: "tptag_1" }] }],
        delete: [],
      },
      caching,
      "post_tag"
    )

    expect(tags.sort()).toEqual(
      [
        "updated:tptag_1",
        "Row:list:*",
        "TestPostTag:list:*",
        "TestPost:list:*",
      ].sort()
    )
  })

  it("adds no other collection's tag when no relation points at the one written", async () => {
    const caching = createCaching()

    const tags = await runStep(
      {
        create: [],
        update: [{ serviceKey: "TestFooter", rows: [{ id: "tfoot_1" }] }],
        delete: [],
      },
      caching,
      "footer"
    )

    expect(tags.sort()).toEqual(
      ["updated:tfoot_1", "Row:list:*", "TestFooter:list:*"].sort()
    )
  })

  it("computes nothing for an operation the write does not make", async () => {
    const caching = createCaching()

    await runStep(
      {
        create: [],
        update: [{ serviceKey: "TestPost", rows: [{ id: "tpost_1" }] }],
        delete: [{ serviceKey: "TestCard", ids: [] }],
      },
      caching
    )

    expect(caching.computeTags).toHaveBeenCalledTimes(1)
    expect(caching.computeTags).toHaveBeenCalledWith(expect.anything(), {
      operation: "updated",
    })
  })

  it("answers no tags in an app without the Caching Module", async () => {
    await expect(
      runStep(
        {
          create: [],
          update: [{ serviceKey: "TestPost", rows: [{ id: "tpost_1" }] }],
          delete: [],
        },
        undefined
      )
    ).resolves.toEqual([])
  })
})
