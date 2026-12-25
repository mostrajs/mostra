import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type CreateCmsDocumentContentInput,
  createCmsDocumentContentStep,
} from "../create-cms-document-content"
import type { RowCalls } from "../../../../lib/document/admin-shared/types/document-write"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (
      _nameOrConfig: unknown,
      invoke: unknown,
      compensate: unknown
    ) => [invoke, compensate],
  }
})

type CreatedIds = { serviceKey: string; ids: string[] }[]

/**
 * Builds the test module's service with the methods a write calls.
 *
 * @returns The service, which returns each created row as given.
 */
const createTestModuleService = () => ({
  createTestPosts: jest.fn(async (rows: Record<string, unknown>[]) =>
    rows.map((row) => ({ ...row, mostra_status: "draft" }))
  ),
  deleteTestPosts: jest.fn(async (_ids: string[]) => undefined),
  createTestAreas: jest.fn(async (rows: Record<string, unknown>[]) => rows),
})

/**
 * Builds a container holding the CMS module and the test module.
 *
 * @param contentService - The test module's service.
 * @returns The container.
 */
const buildContainer = (
  contentService: ReturnType<typeof createTestModuleService>
) => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [TEST_CONTENT_MODULE]: contentService,
  }

  return {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
}

/**
 * Returns the step's invoke and compensate handlers.
 *
 * @returns Both handlers.
 */
const getInvokeAndCompensate = () => {
  type Container = ReturnType<typeof buildContainer>
  const [invoke, compensate] = createCmsDocumentContentStep as unknown as [
    (
      input: CreateCmsDocumentContentInput,
      context: { container: Container }
    ) => Promise<{ compensateInput: CreatedIds }>,
    (
      createdIds: CreatedIds | undefined,
      context: { container: Container }
    ) => Promise<void>,
  ]

  return { invoke, compensate }
}

/**
 * Awaits a call that must fail and returns its error.
 *
 * @param call - The call.
 * @returns The error, with the step response a permanent failure carries.
 */
const catchFailure = async (call: Promise<unknown>) => {
  try {
    await call
  } catch (error) {
    return error as Error & { getStepResponse: () => { output: unknown } }
  }

  throw new Error("Expected the call to fail")
}

const CREATE: RowCalls = [
  {
    serviceKey: "TestPost",
    rows: [{ id: "tpost_1", title: "Soup", notes: "Simmer" }],
  },
]

describe("createCmsDocumentContentStep", () => {
  it("creates the rows through the generated method", async () => {
    const contentService = createTestModuleService()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "post", create: CREATE },
      { container: buildContainer(contentService) }
    )

    expect(contentService.createTestPosts).toHaveBeenCalledWith(CREATE[0].rows)
  })

  it("deletes exactly what the run created during compensation", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "post", create: CREATE },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(response.compensateInput).toEqual([
      { serviceKey: "TestPost", ids: ["tpost_1"] },
    ])
    expect(contentService.deleteTestPosts).toHaveBeenCalledWith(["tpost_1"])
  })

  it("does nothing during compensation when the run wrote nothing", async () => {
    const contentService = createTestModuleService()
    const { compensate } = getInvokeAndCompensate()

    await compensate(undefined, { container: buildContainer(contentService) })

    expect(contentService.deleteTestPosts).not.toHaveBeenCalled()
  })

  it("answers a permanent failure holding the calls made when a later call fails", async () => {
    const contentService = createTestModuleService()
    contentService.createTestAreas.mockRejectedValueOnce(new Error("Lost"))
    const { invoke } = getInvokeAndCompensate()

    const error = await catchFailure(
      invoke(
        {
          collection: "post",
          create: [
            ...CREATE,
            {
              serviceKey: "TestArea",
              rows: [{ id: "tarea_1", name: "sections" }],
            },
          ],
        },
        { container: buildContainer(contentService) }
      )
    )

    expect(error.message).toBe("Lost")
    expect(error.getStepResponse().output).toEqual([
      { serviceKey: "TestPost", ids: ["tpost_1"] },
    ])
  })

  it("throws a first call's error as it is", async () => {
    const contentService = createTestModuleService()
    const failure = new Error("Lost")
    contentService.createTestPosts.mockRejectedValueOnce(failure)
    const { invoke } = getInvokeAndCompensate()

    await expect(
      invoke(
        { collection: "post", create: CREATE },
        { container: buildContainer(contentService) }
      )
    ).rejects.toBe(failure)
  })
})
