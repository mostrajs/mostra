import { CMS_MODULE } from "../../../../modules/cms"
import CmsModuleService, {
  type CreateCmsVersionInput,
} from "../../../../modules/cms/service"
import { createCmsVersionStep } from "../create-cms-version"
import { DocumentStatus } from "../../../../lib/collection"
import { DocumentUpdateAction } from "../../../../lib/document"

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

type CreatedVersion = { id: string; previous_latest_id: string | null }

/**
 * Builds the `cms` service, whose document has the given latest version. Its own methods run as they
 * are, over the generated methods it mocks.
 *
 * @param latestId - The id of the version that is latest now, if any.
 * @returns The service.
 */
const createCmsService = (latestId?: string) => ({
  listMostraCmsVersions: jest.fn(async () =>
    latestId ? [{ id: latestId }] : []
  ),
  createNextCmsVersion: jest.fn(async (input: CreateCmsVersionInput) => ({
    ...input,
    id: "cmsver_new",
    version: 2,
    latest: true,
  })),
  deleteMostraCmsVersions: jest.fn(async () => undefined),
  updateMostraCmsVersions: jest.fn(async () => undefined),
  findLatestVersionId: CmsModuleService.prototype.findLatestVersionId,
  updateLatestVersion: CmsModuleService.prototype.updateLatestVersion,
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
const [invoke, compensate] = createCmsVersionStep as unknown as [
  (
    input: CreateCmsVersionInput,
    context: { container: Container }
  ) => Promise<{ compensateInput: CreatedVersion }>,
  (
    created: CreatedVersion | undefined,
    context: { container: Container }
  ) => Promise<void>,
]

const INPUT: CreateCmsVersionInput = {
  collection: "post",
  document_id: "tpost_1",
  locale: "de-DE",
  snapshot: { title: "Soup" },
  status: DocumentStatus.DRAFT,
  changed_fields: ["title"],
  change_type: DocumentUpdateAction.SAVE,
  created_by: "user_1",
}

describe("createCmsVersionStep", () => {
  it("records the version through createNextCmsVersion, noting the previous latest", async () => {
    const cmsService = createCmsService("cmsver_old")

    const response = await invoke(INPUT, {
      container: buildContainer(cmsService),
    })

    expect(cmsService.createNextCmsVersion).toHaveBeenCalledWith(INPUT)
    expect(cmsService.listMostraCmsVersions).toHaveBeenCalledWith(
      {
        collection: "post",
        document_id: "tpost_1",
        locale: "de-DE",
        latest: true,
      },
      { select: ["id"], take: 1 }
    )
    expect(response.compensateInput).toEqual({
      id: "cmsver_new",
      previous_latest_id: "cmsver_old",
    })
  })

  it("deletes the new version, then makes the previous one latest again, during compensation", async () => {
    const cmsService = createCmsService()

    await compensate(
      { id: "cmsver_new", previous_latest_id: "cmsver_old" },
      { container: buildContainer(cmsService) }
    )

    expect(cmsService.deleteMostraCmsVersions).toHaveBeenCalledWith([
      "cmsver_new",
    ])
    expect(cmsService.updateMostraCmsVersions).toHaveBeenCalledWith({
      id: "cmsver_old",
      latest: true,
    })
    expect(
      cmsService.deleteMostraCmsVersions.mock.invocationCallOrder[0]
    ).toBeLessThan(
      cmsService.updateMostraCmsVersions.mock.invocationCallOrder[0]
    )
  })

  it("only deletes the new version when there was no latest before it", async () => {
    const cmsService = createCmsService()

    await compensate(
      { id: "cmsver_new", previous_latest_id: null },
      { container: buildContainer(cmsService) }
    )

    expect(cmsService.updateMostraCmsVersions).not.toHaveBeenCalled()
  })
})
