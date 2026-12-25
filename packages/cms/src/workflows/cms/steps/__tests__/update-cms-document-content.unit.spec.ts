import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type UpdateCmsDocumentContentInput,
  updateCmsDocumentContentStep,
} from "../update-cms-document-content"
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

type StoredRows = { serviceKey: string; rows: Record<string, unknown>[] }[]

/**
 * Builds the test module's service with the method an update calls.
 *
 * @returns The service, which returns each updated row as given.
 */
const createTestModuleService = () => ({
  updateTestPosts: jest.fn(async (rows: Record<string, unknown>[]) =>
    rows.map((row) => ({ ...row, mostra_status: "draft" }))
  ),
  updateTestCardGrids: jest.fn(async (rows: Record<string, unknown>[]) => rows),
  updateTestCards: jest.fn(async (rows: Record<string, unknown>[]) => rows),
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
  const [invoke, compensate] = updateCmsDocumentContentStep as unknown as [
    (
      input: UpdateCmsDocumentContentInput,
      context: { container: Container }
    ) => Promise<{ compensateInput: StoredRows }>,
    (
      storedRows: StoredRows | undefined,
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

const UPDATE: RowCalls = [
  {
    serviceKey: "TestPost",
    rows: [{ id: "tpost_1", notes: null, mostra_updated_by: "user_2" }],
  },
]

const STORED = {
  id: "tpost_1",
  title: "Soup",
  notes: "Simmer",
  mostra_created_by: "user_1",
  mostra_updated_by: "user_1",
  mostra_areas: [
    { id: "tarea_1", mostra_name: "sections", mostra_parent_id: null },
  ],
  sections: [
    {
      id: "tcgrid_1",
      mostra_block_type: "card_grid",
      title: "Chop",
      mostra_rank: 0,
      mostra_area_id: "tarea_1",
    },
  ],
}

const CARD_GRID_UPDATE: RowCalls[number] = {
  serviceKey: "TestCardGrid",
  rows: [
    {
      id: "tcgrid_1",
      title: "Dice",
      mostra_rank: 1,
      mostra_area_id: "tarea_2",
    },
  ],
}

describe("updateCmsDocumentContentStep", () => {
  it("updates the rows through the generated method", async () => {
    const contentService = createTestModuleService()
    const { invoke } = getInvokeAndCompensate()

    await invoke(
      { collection: "post", update: UPDATE, stored: STORED },
      { container: buildContainer(contentService) }
    )

    expect(contentService.updateTestPosts).toHaveBeenCalledWith(UPDATE[0].rows)
  })

  it("writes the stored values of the updated columns back during compensation", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      { collection: "post", update: UPDATE, stored: STORED },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.updateTestPosts).toHaveBeenLastCalledWith([
      { id: "tpost_1", notes: "Simmer", mostra_updated_by: "user_1" },
    ])
  })

  it("writes a manyToMany's stored ids back under its relation during compensation", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()
    const update: RowCalls = [
      { serviceKey: "TestPost", rows: [{ id: "tpost_1", tags: ["tptag_3"] }] },
    ]

    const response = await invoke(
      {
        collection: "post",
        update,
        stored: { ...STORED, tag_ids: ["tptag_1", "tptag_2"] },
      },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.updateTestPosts).toHaveBeenLastCalledWith([
      { id: "tpost_1", tags: ["tptag_1", "tptag_2"] },
    ])
  })

  it("does nothing during compensation when the run wrote nothing", async () => {
    const contentService = createTestModuleService()
    const { compensate } = getInvokeAndCompensate()

    await compensate(undefined, { container: buildContainer(contentService) })

    expect(contentService.updateTestPosts).not.toHaveBeenCalled()
  })

  it("writes a block's stored values back during compensation", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()

    const response = await invoke(
      {
        collection: "post",
        update: [...UPDATE, CARD_GRID_UPDATE],
        stored: STORED,
      },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.updateTestCardGrids).toHaveBeenLastCalledWith([
      {
        id: "tcgrid_1",
        title: "Chop",
        mostra_rank: 0,
        mostra_area_id: "tarea_1",
      },
    ])
  })

  it("writes a card's stored values back during compensation, from a card grid's items", async () => {
    const contentService = createTestModuleService()
    const { invoke, compensate } = getInvokeAndCompensate()
    const stored = {
      ...STORED,
      sections: [
        {
          ...STORED.sections[0],
          items: [
            {
              id: "tcard_1",
              mostra_block_type: "card",
              title: "Sharp",
              mostra_rank: 0,
              mostra_area_id: "tarea_2",
            },
          ],
        },
      ],
    }

    const response = await invoke(
      {
        collection: "post",
        update: [
          {
            serviceKey: "TestCard",
            rows: [
              {
                id: "tcard_1",
                title: "Blunt",
                mostra_rank: 3,
                mostra_area_id: "tarea_1",
              },
            ],
          },
        ],
        stored,
      },
      { container: buildContainer(contentService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(contentService),
    })

    expect(contentService.updateTestCards).toHaveBeenLastCalledWith([
      {
        id: "tcard_1",
        title: "Sharp",
        mostra_rank: 0,
        mostra_area_id: "tarea_2",
      },
    ])
  })

  it("answers a permanent failure holding the calls made when a later call fails", async () => {
    const contentService = createTestModuleService()
    contentService.updateTestCardGrids.mockRejectedValueOnce(new Error("Lost"))
    const { invoke } = getInvokeAndCompensate()

    const error = await catchFailure(
      invoke(
        {
          collection: "post",
          update: [...UPDATE, CARD_GRID_UPDATE],
          stored: STORED,
        },
        { container: buildContainer(contentService) }
      )
    )

    expect(error.message).toBe("Lost")
    expect(error.getStepResponse().output).toEqual([
      {
        serviceKey: "TestPost",
        rows: [{ id: "tpost_1", notes: "Simmer", mostra_updated_by: "user_1" }],
      },
    ])
  })

  it("throws a first call's error as it is", async () => {
    const contentService = createTestModuleService()
    const failure = new Error("Lost")
    contentService.updateTestPosts.mockRejectedValueOnce(failure)
    const { invoke } = getInvokeAndCompensate()

    await expect(
      invoke(
        { collection: "post", update: UPDATE, stored: STORED },
        { container: buildContainer(contentService) }
      )
    ).rejects.toBe(failure)
  })
})
