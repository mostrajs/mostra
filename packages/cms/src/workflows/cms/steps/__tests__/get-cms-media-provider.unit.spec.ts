import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { ClientMediaProvider } from "../../../../lib/media/admin-shared/types/media"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { getCmsMediaProviderStep } from "../get-cms-media-provider"
import type { Config } from "../../../../lib/config/types/config"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with a container holding the CMS module.
 *
 * @param config - The config the CMS module holds; the test config when left out.
 * @returns The step's output.
 */
const runStep = async (config?: Config): Promise<ClientMediaProvider> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = getCmsMediaProviderStep as unknown as (
    input: void,
    context: { container: typeof container }
  ) => Promise<{ output: ClientMediaProvider }>

  return (await invoke(undefined, { container })).output
}

describe("getCmsMediaProviderStep", () => {
  it("tells whether the provider can be searched, and its upload limit", async () => {
    await expect(runStep()).resolves.toEqual({
      searchable: false,
      maxFileSize: 10 * 1024 * 1024,
    })
  })

  it("takes the upload limit from the provider's options", async () => {
    const config = buildTestConfig()
    config.media!.provider.options = { maxFileSize: 2048 }

    await expect(runStep(config)).resolves.toEqual({
      searchable: false,
      maxFileSize: 2048,
    })
  })

  it("answers null for a config without a provider", async () => {
    const config = buildTestConfig()
    delete config.media
    delete config.collections[0].fields!.cover
    delete config.collections[0].fields!.gallery
    // The media section holds only those two fields, so it goes with them.
    config.collections[0].admin.sections =
      config.collections[0].admin.sections.filter(({ key }) => key !== "media")
    delete config.blocks![1].fields!.image
    delete config.blocks!.find(({ slug }) => slug === "hero")!.fields!.image
    // The page's sharing image sits in its tabs, so the page goes with it.
    config.collections = config.collections.filter(
      ({ slug }) => slug !== "page"
    )

    await expect(runStep(config)).resolves.toBeNull()
  })
})
