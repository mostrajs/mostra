import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { FileMediaProvider } from "../../../../lib/media-provider/file-media-provider"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { validateCmsMediaSearchStep } from "../validate-cms-media-search"
import type { Config } from "../../../../lib/config/types/config"
import type { MediaList } from "../../../../lib/media-provider/admin-shared/types/media-list"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** A provider over the File Module that can be searched. */
class SearchableProvider extends FileMediaProvider {
  static identifier = "searchable"

  /**
   * Answers an empty page.
   *
   * @returns No records.
   */
  async list(): Promise<MediaList> {
    return { media: [], count: 0 }
  }
}

/**
 * Runs the step with a container holding the CMS module.
 *
 * @param config - The config the CMS module holds; the test config when left out.
 * @returns What the step resolves to.
 */
const runStep = (config?: Config) => {
  const container = {
    resolve: (name: string) => {
      if (name === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${name}`)
    },
  }
  const invoke = validateCmsMediaSearchStep as unknown as (
    input: void,
    context: { container: typeof container }
  ) => Promise<unknown>

  return invoke(undefined, { container })
}

describe("validateCmsMediaSearchStep", () => {
  it("passes a provider with a list", async () => {
    const config = buildTestConfig()
    config.media = { provider: { resolve: SearchableProvider } }

    await expect(runStep(config)).resolves.toBeDefined()
  })

  it("refuses a provider without a list", async () => {
    await expect(runStep()).rejects.toMatchObject({
      type: "not_allowed",
      message: 'The media provider "file" does not support search',
    })
  })
})
