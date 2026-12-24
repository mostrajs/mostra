import { CMS_MODULE } from "../../../../modules/cms"
import {
  type DeleteCmsVersionsInput,
  deleteCmsVersionsStep,
} from "../delete-cms-versions"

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

/**
 * Builds the `cms` service with the methods a delete and its undo call.
 *
 * @returns The service.
 */
const createCmsService = () => ({
  softDeleteMostraCmsVersions: jest.fn(async () => undefined),
  restoreMostraCmsVersions: jest.fn(async () => undefined),
})

/**
 * Builds a container holding the `cms` service.
 *
 * @param cmsService - The service.
 * @returns The container.
 */
const buildContainer = (cmsService: ReturnType<typeof createCmsService>) => ({
  resolve: jest.fn((registrationName: string) => {
    if (registrationName === CMS_MODULE) {
      return cmsService
    }
    throw new Error(`Unexpected dependency: ${registrationName}`)
  }),
})

type Container = ReturnType<typeof buildContainer>
const [invoke, compensate] = deleteCmsVersionsStep as unknown as [
  (
    input: DeleteCmsVersionsInput,
    context: { container: Container }
  ) => Promise<{ compensateInput: string[] }>,
  (
    ids: string[] | undefined,
    context: { container: Container }
  ) => Promise<void>,
]

describe("deleteCmsVersionsStep", () => {
  it("soft-deletes the versions, and restores the same ones during compensation", async () => {
    const cmsService = createCmsService()

    const response = await invoke(
      { ids: ["cmsver_1", "cmsver_2"] },
      { container: buildContainer(cmsService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(cmsService),
    })

    expect(cmsService.softDeleteMostraCmsVersions).toHaveBeenCalledWith([
      "cmsver_1",
      "cmsver_2",
    ])
    expect(cmsService.restoreMostraCmsVersions).toHaveBeenCalledWith([
      "cmsver_1",
      "cmsver_2",
    ])
  })

  it("does nothing without ids", async () => {
    const cmsService = createCmsService()

    const response = await invoke(
      { ids: [] },
      { container: buildContainer(cmsService) }
    )
    await compensate(response.compensateInput, {
      container: buildContainer(cmsService),
    })

    expect(cmsService.softDeleteMostraCmsVersions).not.toHaveBeenCalled()
    expect(cmsService.restoreMostraCmsVersions).not.toHaveBeenCalled()
  })
})
