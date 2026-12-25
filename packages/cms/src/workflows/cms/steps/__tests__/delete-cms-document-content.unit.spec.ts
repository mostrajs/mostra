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

/** Query's answer to the read of the post's live rows. */
const LIVE_POST = {
  id: "tpost_1",
  mostra_areas: [
    {
      id: "tarea_1",
      card_grids: [{ id: "tcgrid_1" }, { id: "tcgrid_2" }],
      image_texts: [{ id: "timgtx_1" }],
    },
  ],
}

/**
 * Builds Query with its graph method.
 *
 * @param rows - The live documents the method returns.
 * @returns Query.
 */
const createQuery = (rows: Record<string, unknown>[] = [LIVE_POST]) => ({
  graph: jest.fn(async (_input: unknown) => ({ data: rows })),
})

/**
 * Builds the test module's service with the methods a delete and its undo call. A restore of the
 * post brings back its area, its live card grids and a card grid an earlier save removed.
 *
 * @returns The service.
 */
const createTestModuleService = () => ({
  softDeleteTestPosts: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestCardGrids: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestImageTexts: jest.fn(async (_ids: string[]) => undefined),
  softDeleteTestMenuLinks: jest.fn(async (_ids: string[]) => undefined),
  restoreTestCardGrids: jest.fn(async (_ids: string[]) => ({
    test_card_grid_id: ["tcgrid_2"],
  })),
  restoreTestPosts: jest.fn(
    async (_ids: string[]): Promise<Record<string, string[]>> => ({
      test_post_id: ["tpost_1"],
      test_area_id: ["tarea_1"],
      test_card_grid_id: ["tcgrid_1", "tcgrid_2", "tcgrid_old"],
      test_image_text_id: ["timgtx_1"],
    })
  ),
})

/**
 * Builds a container holding the CMS module and the test module.
 *
 * @param contentService - The test module's service.
 * @param query - Query.
 * @returns The container.
 */
const buildContainer = (
  contentService: ReturnType<typeof createTestModuleService>,
  query = createQuery()
) => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(buildTestConfig()),
    [TEST_CONTENT_MODULE]: contentService,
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
    ) => Promise<{ output: string[]; compensateInput: DeletedRows }>,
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
  { serviceKey: "TestCardGrid", ids: ["tcgrid_2"] },
  { serviceKey: "TestImageText", ids: ["timgtx_1"] },
]

describe("deleteCmsDocumentContentStep", () => {
  it("soft-deletes the rows through the generated methods", async () => {
    const contentService = createTestModuleService()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "post", delete: DELETE, id: "tpost_1" },
      { container: buildContainer(contentService) }
    )

    expect(contentService.softDeleteTestCardGrids).toHaveBeenCalledWith([
      "tcgrid_2",
    ])
    expect(contentService.softDeleteTestImageTexts).toHaveBeenCalledWith([
      "timgtx_1",
    ])
  })

  it("returns the ids of every row live before the delete, a block of an area the config no longer has included", async () => {
    const contentService = createTestModuleService()
    const query = createQuery([
      {
        id: "tpost_1",
        mostra_areas: [
          ...LIVE_POST.mostra_areas,
          { id: "tarea_aside", card_grids: [{ id: "tcgrid_aside" }] },
        ],
      },
    ])
    const { invoke } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "post",
        delete: [{ serviceKey: "TestPost", ids: ["tpost_1"] }],
        id: "tpost_1",
      },
      { container: buildContainer(contentService, query) }
    )

    expect(response.output).toEqual(
      expect.arrayContaining([
        "tpost_1",
        "tcgrid_1",
        "tcgrid_aside",
        "timgtx_1",
      ])
    )
  })

  it("restores what the run deleted during compensation, keeping what was live", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "post", delete: DELETE.slice(0, 1), id: "tpost_1" },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.restoreTestCardGrids).toHaveBeenCalledWith([
      "tcgrid_2",
    ])
    // The restored card grid was live, so nothing is deleted again.
    expect(contentService.softDeleteTestCardGrids).toHaveBeenCalledTimes(1)
  })

  it("answers a permanent failure holding the calls made when a later call fails", async () => {
    const contentService = createTestModuleService()
    contentService.softDeleteTestImageTexts.mockRejectedValueOnce(
      new Error("Lost")
    )
    const { invoke } = getInvokeAndCompensate()

    const error = await catchFailure(
      invoke(
        { collection: "post", delete: DELETE, id: "tpost_1" },
        { container: buildContainer(contentService) }
      )
    )

    expect(error.message).toBe("Lost")
    expect(error.getStepResponse().output).toMatchObject({
      deleted: [{ serviceKey: "TestCardGrid", ids: ["tcgrid_2"] }],
    })
  })

  it("throws a first call's error as it is", async () => {
    const contentService = createTestModuleService()
    const failure = new Error("Lost")
    contentService.softDeleteTestCardGrids.mockRejectedValueOnce(failure)
    const { invoke } = getInvokeAndCompensate()

    await expect(
      invoke(
        { collection: "post", delete: DELETE, id: "tpost_1" },
        { container: buildContainer(contentService) }
      )
    ).rejects.toBe(failure)
  })

  it("does nothing during compensation when the run deleted nothing", async () => {
    const contentService = createTestModuleService()
    const { compensate } = getInvokeAndCompensate()

    await compensate(undefined, { container: buildContainer(contentService) })

    expect(contentService.restoreTestCardGrids).not.toHaveBeenCalled()
  })

  it("makes no call and keeps nothing to undo when the write deletes nothing", async () => {
    const contentService = createTestModuleService()
    const query = createQuery()
    const { invoke } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "post", delete: [], id: "tpost_1" },
      { container: buildContainer(contentService, query) }
    )

    expect(response.output).toEqual([])
    expect(response.compensateInput).toEqual({ deleted: [], live: [] })
    expect(contentService.softDeleteTestCardGrids).not.toHaveBeenCalled()
    expect(query.graph).not.toHaveBeenCalled()
  })

  it("restores a deleted document and deletes again a block removed before, during compensation", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "post",
        delete: [{ serviceKey: "TestPost", ids: ["tpost_1"] }],
        id: "tpost_1",
      },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.softDeleteTestPosts).toHaveBeenCalledWith(["tpost_1"])
    expect(contentService.restoreTestPosts).toHaveBeenCalledWith(["tpost_1"])
    expect(contentService.softDeleteTestCardGrids).toHaveBeenCalledWith([
      "tcgrid_old",
    ])
    expect(contentService.softDeleteTestImageTexts).not.toHaveBeenCalled()
  })

  it("reads the ids of every live row of the document before the delete", async () => {
    const contentService = createTestModuleService()
    const query = createQuery()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "post", delete: DELETE, id: "tpost_1" },
      { container: buildContainer(contentService, query) }
    )

    expect(query.graph).toHaveBeenCalledTimes(1)
    expect(query.graph).toHaveBeenCalledWith({
      entity: "test_post",
      fields: [
        "id",
        "mostra_areas.id",
        "mostra_areas.card_grids.id",
        "mostra_areas.image_texts.id",
        "mostra_areas.cards.id",
        "mostra_areas.heroes.id",
        "mostra_areas.texts.id",
        "mostra_areas.accordion_items.id",
      ],
      filters: { id: "tpost_1" },
    })
    expect(query.graph.mock.invocationCallOrder[0]).toBeLessThan(
      contentService.softDeleteTestCardGrids.mock.invocationCallOrder[0]
    )
  })

  it("reads no areas of a collection without them", async () => {
    const contentService = createTestModuleService()
    const query = createQuery([{ id: "tmlink_1" }])
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      {
        collection: "menu_link",
        delete: [{ serviceKey: "TestMenuLink", ids: ["tmlink_1"] }],
        id: "tmlink_1",
      },
      { container: buildContainer(contentService, query) }
    )

    expect(query.graph).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ["id"] })
    )
  })

  it("keeps the blocks of an area the config no longer has and those past maxDepth, during compensation", async () => {
    const contentService = createTestModuleService()
    const query = createQuery([
      {
        id: "tpost_1",
        mostra_areas: [
          ...LIVE_POST.mostra_areas,
          { id: "tarea_aside", card_grids: [{ id: "tcgrid_aside" }] },
          { id: "tarea_deep", card_grids: [{ id: "tcgrid_deep" }] },
        ],
      },
    ])
    contentService.restoreTestPosts.mockResolvedValueOnce({
      test_post_id: ["tpost_1"],
      test_area_id: ["tarea_1", "tarea_aside", "tarea_deep"],
      test_card_grid_id: [
        "tcgrid_1",
        "tcgrid_2",
        "tcgrid_old",
        "tcgrid_aside",
        "tcgrid_deep",
      ],
      test_image_text_id: ["timgtx_1"],
    })
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "post",
        delete: [{ serviceKey: "TestPost", ids: ["tpost_1"] }],
        id: "tpost_1",
      },
      { container: buildContainer(contentService, query) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService, query),
    })

    expect(contentService.softDeleteTestCardGrids.mock.calls).toEqual([
      [["tcgrid_old"]],
    ])
  })
})
