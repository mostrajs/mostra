import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type ListCmsTakenValuesInput,
  listCmsTakenValuesStep,
} from "../list-cms-taken-values"
import type { Config } from "../../../../lib/config/types/config"
import type { TakenValues } from "../../types/taken-values"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds the test module's service with its list method.
 *
 * @param rows - The rows the method returns.
 * @returns The service.
 */
const createTestModuleService = (rows: Record<string, unknown>[] = []) => ({
  listTestPosts: jest.fn(
    async (_filters: Record<string, unknown>, _config: { select: string[] }) =>
      rows
  ),
})

/**
 * Runs the step on the post collection.
 *
 * @param document - The submitted values.
 * @param contentService - The test module's service.
 * @param config - The CMS config, or the test config when left out.
 * @param id - The edited document's id.
 * @returns The step's output.
 */
const runStep = async (
  document: Record<string, unknown>,
  contentService = createTestModuleService(),
  config?: Config,
  id?: string
): Promise<TakenValues> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(config ?? buildTestConfig()),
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
  const invoke = listCmsTakenValuesStep as unknown as (
    stepInput: ListCmsTakenValuesInput,
    context: { container: typeof container }
  ) => Promise<{ output: TakenValues }>

  return (await invoke({ collection: "post", document, id }, { container }))
    .output
}

describe("listCmsTakenValuesStep", () => {
  it("looks up a submitted slug by its value and its suffixed forms", async () => {
    const contentService = createTestModuleService([{ slug: "soup" }])

    const taken = await runStep({ title: "Soup", slug: "soup" }, contentService)

    expect(contentService.listTestPosts).toHaveBeenCalledWith(
      { $or: [{ slug: "soup" }, { slug: { $like: "soup-%" } }] },
      { select: ["slug"] }
    )
    expect(taken).toEqual({ slug: ["soup"] })
  })

  it("looks up an empty slug by the slug of its source and its suffixes", async () => {
    const contentService = createTestModuleService()

    await runStep({ title: "Żurek" }, contentService)

    expect(contentService.listTestPosts.mock.calls[0][0]).toEqual({
      $or: [{ slug: "zurek" }, { slug: { $like: "zurek-%" } }],
    })
  })

  it("looks up the slug the field's own transform builds", async () => {
    const config = buildTestConfig()
    config.collections[0].fields!.slug = {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      serverTransform: (text) => `post-${text.length}`,
    }
    const contentService = createTestModuleService()

    await runStep({ title: "Soup" }, contentService, config)

    expect(contentService.listTestPosts.mock.calls[0][0]).toEqual({
      $or: [{ slug: "post-4" }, { slug: { $like: "post-4-%" } }],
    })
  })

  it("looks up the slug of a default the body leaves out, for a new document alone", async () => {
    const config = buildTestConfig()
    Object.assign(config.collections[0].fields!.title, {
      defaultValue: "Daily soup",
    })
    const created = createTestModuleService()
    const edited = createTestModuleService()

    await runStep({ notes: "Simmer" }, created, config)
    await runStep({ notes: "Simmer" }, edited, config, "tpost_1")

    expect(created.listTestPosts.mock.calls[0][0]).toEqual({
      $or: [{ slug: "daily-soup" }, { slug: { $like: "daily-soup-%" } }],
    })
    expect(edited.listTestPosts).not.toHaveBeenCalled()
  })

  it("leaves the edited document out of the lookup", async () => {
    const contentService = createTestModuleService()

    await runStep({ slug: "soup" }, contentService, undefined, "tpost_1")

    expect(contentService.listTestPosts.mock.calls[0][0]).toEqual({
      $or: [{ slug: "soup" }, { slug: { $like: "soup-%" } }],
      id: { $ne: "tpost_1" },
    })
  })

  it("reads nothing when there is nothing to look up", async () => {
    const contentService = createTestModuleService()

    const taken = await runStep({ notes: "Simmer" }, contentService)

    expect(taken).toEqual({})
    expect(contentService.listTestPosts).not.toHaveBeenCalled()
  })
})
