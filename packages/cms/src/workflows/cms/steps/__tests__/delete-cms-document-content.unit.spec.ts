import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type DeleteCmsDocumentContentInput,
  deleteCmsDocumentContentStep,
} from "../delete-cms-document-content"
import type { RowIds } from "../../../../lib/document/admin-shared/types/document-write"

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

type DeletedRows = { deleted: RowIds; live: RowIds }

/** Query's answer to the read of the recipe's live rows. */
const LIVE_RECIPE = {
  id: "trec_1",
  mostra_areas: [
    {
      id: "tsec_1",
      steps: [{ id: "tstep_1" }, { id: "tstep_2" }],
      callouts: [{ id: "tcall_1" }],
    },
  ],
}

/**
 * Builds Query with its graph method.
 *
 * @param rows - The live documents the method returns.
 * @returns Query.
 */
const createQuery = (rows: Record<string, unknown>[] = [LIVE_RECIPE]) => ({
  graph: jest.fn(async (_input: unknown) => ({ data: rows })),
})

/**
 * Builds the test module's service with the methods a delete and its undo call. A restore of the
 * recipe brings back its area, its live steps and a step an earlier save removed.
 *
 * @returns The service.
 */
const createTestModuleService = () => ({
  softDeleteTestRecipes: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestSteps: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestCallouts: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestSettingsLinks: jest.fn(async (_ids: string[]) => undefined),
  restoreTestSteps: jest.fn(async (_ids: string[]) => ({
    test_step_id: ["tstep_2"],
  })),
  restoreTestRecipes: jest.fn(
    async (_ids: string[]): Promise<Record<string, string[]>> => ({
      test_recipe_id: ["trec_1"],
      test_section_id: ["tsec_1"],
      test_step_id: ["tstep_1", "tstep_2", "tstep_old"],
      test_callout_id: ["tcall_1"],
    })
  ),
})

/**
 * Builds a container holding the CMS module and the test module.
 *
 * @param service - The test module's service.
 * @param query - Query.
 * @returns The container.
 */
const buildContainer = (
  service: ReturnType<typeof createTestModuleService>,
  query = createQuery()
) => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [TEST_CONTENT_MODULE]: service,
    [ContainerRegistrationKeys.QUERY]: query,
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
  const [invoke, compensate] = deleteCmsDocumentContentStep as unknown as [
    (
      input: DeleteCmsDocumentContentInput,
      context: { container: Container }
    ) => Promise<{ compensateInput: DeletedRows }>,
    (
      deletedRows: DeletedRows | undefined,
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

const DELETE: RowIds = [
  { key: "TestStep", ids: ["tstep_2"] },
  { key: "TestCallout", ids: ["tcall_1"] },
]

describe("deleteCmsDocumentContentStep", () => {
  it("soft-deletes the rows through the generated methods", async () => {
    const service = createTestModuleService()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "recipe", delete: DELETE, id: "trec_1" },
      { container: buildContainer(service) }
    )

    expect(service.softDeleteTestSteps).toHaveBeenCalledWith(["tstep_2"])
    expect(service.softDeleteTestCallouts).toHaveBeenCalledWith(["tcall_1"])
  })

  it("restores what the run deleted during compensation, keeping what was live", async () => {
    const service = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "recipe", delete: DELETE.slice(0, 1), id: "trec_1" },
      { container: buildContainer(service) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(service),
    })

    expect(service.restoreTestSteps).toHaveBeenCalledWith(["tstep_2"])
    // The restored step was live, so nothing is deleted again.
    expect(service.softDeleteTestSteps).toHaveBeenCalledTimes(1)
  })

  it("answers a permanent failure holding the calls made when a later call fails", async () => {
    const service = createTestModuleService()
    service.softDeleteTestCallouts.mockRejectedValueOnce(new Error("Lost"))
    const { invoke } = getInvokeAndCompensate()

    const error = await catchFailure(
      invoke(
        { collection: "recipe", delete: DELETE, id: "trec_1" },
        { container: buildContainer(service) }
      )
    )

    expect(error.message).toBe("Lost")
    expect(error.getStepResponse().output).toMatchObject({
      deleted: [{ key: "TestStep", ids: ["tstep_2"] }],
    })
  })

  it("throws a first call's error as it is", async () => {
    const service = createTestModuleService()
    const failure = new Error("Lost")
    service.softDeleteTestSteps.mockRejectedValueOnce(failure)
    const { invoke } = getInvokeAndCompensate()

    await expect(
      invoke(
        { collection: "recipe", delete: DELETE, id: "trec_1" },
        { container: buildContainer(service) }
      )
    ).rejects.toBe(failure)
  })

  it("does nothing during compensation when the run deleted nothing", async () => {
    const service = createTestModuleService()
    const { compensate } = getInvokeAndCompensate()

    await compensate(undefined, { container: buildContainer(service) })

    expect(service.restoreTestSteps).not.toHaveBeenCalled()
  })

  it("makes no call and keeps nothing to undo when the write deletes nothing", async () => {
    const service = createTestModuleService()
    const query = createQuery()
    const { invoke } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "recipe", delete: [], id: "trec_1" },
      { container: buildContainer(service, query) }
    )

    expect(response.compensateInput).toBeUndefined()
    expect(service.softDeleteTestSteps).not.toHaveBeenCalled()
    expect(query.graph).not.toHaveBeenCalled()
  })

  it("restores a deleted document and deletes again a block removed before, during compensation", async () => {
    const service = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "recipe",
        delete: [{ key: "TestRecipe", ids: ["trec_1"] }],
        id: "trec_1",
      },
      { container: buildContainer(service) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(service),
    })

    expect(service.softDeleteTestRecipes).toHaveBeenCalledWith(["trec_1"])
    expect(service.restoreTestRecipes).toHaveBeenCalledWith(["trec_1"])
    expect(service.softDeleteTestSteps).toHaveBeenCalledWith(["tstep_old"])
    expect(service.softDeleteTestCallouts).not.toHaveBeenCalled()
  })

  it("reads the ids of every live row of the document before the delete", async () => {
    const service = createTestModuleService()
    const query = createQuery()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "recipe", delete: DELETE, id: "trec_1" },
      { container: buildContainer(service, query) }
    )

    expect(query.graph).toHaveBeenCalledTimes(1)
    expect(query.graph).toHaveBeenCalledWith({
      entity: "test_recipe",
      fields: [
        "id",
        "mostra_areas.id",
        "mostra_areas.steps.id",
        "mostra_areas.callouts.id",
        "mostra_areas.tips.id",
      ],
      filters: { id: "trec_1" },
    })
    expect(query.graph.mock.invocationCallOrder[0]).toBeLessThan(
      service.softDeleteTestSteps.mock.invocationCallOrder[0]
    )
  })

  it("reads no areas of a collection without them", async () => {
    const service = createTestModuleService()
    const query = createQuery([{ id: "tlink_1" }])
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      {
        collection: "settings_link",
        delete: [{ key: "TestSettingsLink", ids: ["tlink_1"] }],
        id: "tlink_1",
      },
      { container: buildContainer(service, query) }
    )

    expect(query.graph).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ["id"] })
    )
  })

  it("keeps the blocks of an area the config no longer has and those past maxDepth, during compensation", async () => {
    const service = createTestModuleService()
    const query = createQuery([
      {
        id: "trec_1",
        mostra_areas: [
          ...LIVE_RECIPE.mostra_areas,
          { id: "tsec_aside", steps: [{ id: "tstep_aside" }] },
          { id: "tsec_deep", steps: [{ id: "tstep_deep" }] },
        ],
      },
    ])
    service.restoreTestRecipes.mockResolvedValueOnce({
      test_recipe_id: ["trec_1"],
      test_section_id: ["tsec_1", "tsec_aside", "tsec_deep"],
      test_step_id: [
        "tstep_1",
        "tstep_2",
        "tstep_old",
        "tstep_aside",
        "tstep_deep",
      ],
      test_callout_id: ["tcall_1"],
    })
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "recipe",
        delete: [{ key: "TestRecipe", ids: ["trec_1"] }],
        id: "trec_1",
      },
      { container: buildContainer(service, query) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(service, query),
    })

    expect(service.softDeleteTestSteps.mock.calls).toEqual([[["tstep_old"]]])
  })
})
