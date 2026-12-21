import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type GetCmsCollectionInput,
  getCmsCollectionStep,
} from "../get-cms-collection"
import type { CollectionOptions } from "../../types/collection"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step on a collection of the test config.
 *
 * @param collection - The collection's slug.
 * @returns The step's output.
 */
const runStep = async (collection: string): Promise<CollectionOptions> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = getCmsCollectionStep as unknown as (
    input: GetCmsCollectionInput,
    context: { container: typeof container }
  ) => Promise<{ output: CollectionOptions }>

  return (await invoke({ collection }, { container })).output
}

describe("getCmsCollectionStep", () => {
  it("answers that a collection has drafts", async () => {
    expect(await runStep("post")).toEqual({
      slug: "post",
      drafts: true,
      singleton: false,
    })
  })

  it("answers that a collection has no drafts", async () => {
    expect(await runStep("post_tag")).toEqual({
      slug: "post_tag",
      drafts: false,
      singleton: false,
    })
  })

  it("answers that a collection is a singleton", async () => {
    expect(await runStep("site_settings")).toEqual({
      slug: "site_settings",
      drafts: false,
      singleton: true,
    })
  })

  it("refuses an unknown collection", async () => {
    await expect(runStep("menu")).rejects.toMatchObject({ type: "not_found" })
  })
})
