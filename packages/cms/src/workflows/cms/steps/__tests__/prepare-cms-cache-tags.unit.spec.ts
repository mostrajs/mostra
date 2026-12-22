import { Modules } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { type ClearCmsCacheInput, clearCmsCacheStep } from "../clear-cms-cache"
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
 * Builds the Caching Module with the two methods the step calls. `computeTags` answers a tag per row,
 * named after its operation so a test can tell them apart, and the row's list tag, as Medusa's does.
 *
 * @returns The module.
 */
const createCaching = () => ({
  computeTags: jest.fn(
    async ({ rows }: TaggedRows, { operation }: { operation: string }) =>
      rows.flatMap(({ id }) => [`${operation}:${id}`, "Row:list:*"])
  ),
  clear: jest.fn(async (_input: { tags: string[] }) => undefined),
})

/**
 * Runs the step.
 *
 * @param write - The write the workflow made.
 * @param caching - The Caching Module, or `undefined` for an app without one.
 * @param collection - The slug of the collection written.
 * @returns Nothing; the test reads the module's calls.
 */
const runStep = async (
  write: DocumentWrite,
  caching: ReturnType<typeof createCaching> | undefined,
  collection = "post"
): Promise<void> => {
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
  const invoke = clearCmsCacheStep as unknown as (
    stepInput: ClearCmsCacheInput,
    context: { container: typeof container }
  ) => Promise<unknown>

  await invoke({ collection, write }, { container })
}

describe("clearCmsCacheStep", () => {
  it("clears the tags of every row a write touched, by its operation, the collection's tag and the tags of the collections related to it", async () => {
    const caching = createCaching()

    await runStep(
      {
        create: [{ key: "TestCardGrid", rows: [{ id: "tcgrid_new" }] }],
        update: [
          { key: "TestPost", rows: [{ id: "tpost_1", title: "Soup" }] },
          { key: "TestImageText", rows: [{ id: "timgtx_1" }] },
        ],
        delete: [{ key: "TestCard", ids: ["tcard_1"] }],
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
    expect(caching.clear).toHaveBeenCalledTimes(1)
    expect(caching.clear.mock.calls[0][0].tags.sort()).toEqual(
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

  it("clears the tag of a collection whose relation points at the one written", async () => {
    const caching = createCaching()

    await runStep(
      {
        create: [],
        update: [{ key: "TestPostTag", rows: [{ id: "tptag_1" }] }],
        delete: [],
      },
      caching,
      "post_tag"
    )

    expect(caching.clear.mock.calls[0][0].tags.sort()).toEqual(
      [
        "updated:tptag_1",
        "Row:list:*",
        "TestPostTag:list:*",
        "TestPost:list:*",
      ].sort()
    )
  })

  it("clears no other collection's tag when no relation points at the one written", async () => {
    const caching = createCaching()

    await runStep(
      {
        create: [],
        update: [{ key: "TestFooter", rows: [{ id: "tfoot_1" }] }],
        delete: [],
      },
      caching,
      "footer"
    )

    expect(caching.clear.mock.calls[0][0].tags.sort()).toEqual(
      ["updated:tfoot_1", "Row:list:*", "TestFooter:list:*"].sort()
    )
  })

  it("computes nothing for an operation the write does not make", async () => {
    const caching = createCaching()

    await runStep(
      {
        create: [],
        update: [{ key: "TestPost", rows: [{ id: "tpost_1" }] }],
        delete: [{ key: "TestCard", ids: [] }],
      },
      caching
    )

    expect(caching.computeTags).toHaveBeenCalledTimes(1)
    expect(caching.computeTags).toHaveBeenCalledWith(expect.anything(), {
      operation: "updated",
    })
  })

  it("does nothing in an app without the Caching Module", async () => {
    await expect(
      runStep(
        {
          create: [],
          update: [{ key: "TestPost", rows: [{ id: "tpost_1" }] }],
          delete: [],
        },
        undefined
      )
    ).resolves.toBeUndefined()
  })
})
