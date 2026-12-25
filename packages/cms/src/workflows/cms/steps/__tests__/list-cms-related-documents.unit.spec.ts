import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ListCmsRelatedDocumentsInput,
  listCmsRelatedDocumentsStep,
} from "../list-cms-related-documents"
import type { LiveRelatedIds } from "../../../../lib/document"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds the test module's service with the posts' list method.
 *
 * @param ids - The ids of the live posts the method answers.
 * @returns The service.
 */
const createTestModuleService = (ids: string[] = []) => ({
  listTestPosts: jest.fn(
    async (_filters: Record<string, unknown>, _config: { select: string[] }) =>
      ids.map((id) => ({ id }))
  ),
  listTestPostTags: jest.fn(
    async (_filters: Record<string, unknown>, _config: { select: string[] }) =>
      ids.map((id) => ({ id }))
  ),
})

/**
 * Runs the step.
 *
 * @param input - The collection and the values to check.
 * @param contentService - The test module's service.
 * @returns The step's output.
 */
const runStep = async (
  input: ListCmsRelatedDocumentsInput,
  contentService = createTestModuleService()
): Promise<LiveRelatedIds> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [TEST_CONTENT_MODULE]: contentService,
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsRelatedDocumentsStep as unknown as (
    stepInput: ListCmsRelatedDocumentsInput,
    context: { container: typeof container }
  ) => Promise<{ output: LiveRelatedIds }>

  return (await invoke(input, { container })).output
}

describe("listCmsRelatedDocumentsStep", () => {
  it("reads the ids a relationship holds among the target's live documents", async () => {
    const contentService = createTestModuleService(["tpost_1"])

    await expect(
      runStep(
        {
          collection: "site_settings",
          document: { featured_post_id: "tpost_1" },
        },
        contentService
      )
    ).resolves.toEqual({ featured_post_id: ["tpost_1"] })
    expect(contentService.listTestPosts).toHaveBeenCalledWith(
      { id: ["tpost_1"] },
      { select: ["id"] }
    )
  })

  it("answers no live document for an id the target does not hold", async () => {
    await expect(
      runStep({
        collection: "site_settings",
        document: { featured_post_id: "tpost_gone" },
      })
    ).resolves.toEqual({ featured_post_id: [] })
  })

  it("reads nothing when no relationship holds an id", async () => {
    const contentService = createTestModuleService()

    await expect(
      runStep(
        {
          collection: "site_settings",
          document: { title: "Home", featured_post_id: null },
        },
        contentService
      )
    ).resolves.toEqual({})
    expect(contentService.listTestPosts).not.toHaveBeenCalled()
  })

  it("reads every id of a manyToMany's list in one read of its target", async () => {
    const contentService = createTestModuleService(["tptag_1"])

    await expect(
      runStep(
        {
          collection: "post",
          document: { tag_ids: ["tptag_1", "tptag_gone"] },
        },
        contentService
      )
    ).resolves.toEqual({ tag_ids: ["tptag_1"] })
    expect(contentService.listTestPostTags).toHaveBeenCalledWith(
      { id: ["tptag_1", "tptag_gone"] },
      { select: ["id"] }
    )
  })

  it("reads nothing for an empty list", async () => {
    const contentService = createTestModuleService()

    await expect(
      runStep({ collection: "post", document: { tag_ids: [] } }, contentService)
    ).resolves.toEqual({})
    expect(contentService.listTestPostTags).not.toHaveBeenCalled()
  })

  it("reads a post pointing at itself as any other", async () => {
    await expect(
      runStep(
        {
          collection: "post",
          document: { related_post_id: "tpost_1" },
        },
        createTestModuleService(["tpost_1"])
      )
    ).resolves.toEqual({ related_post_id: ["tpost_1"] })
  })
})
