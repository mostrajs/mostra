import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { FileMediaProvider } from "../../../../lib/media-provider/file-media-provider"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { listCmsMediaStep } from "../list-cms-media"
import type { Config } from "../../../../lib/config/types/config"
import type {
  MediaList,
  MediaListQuery,
} from "../../../../lib/media-provider/admin-shared/types/media-list"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/** A provider over the File Module that can be searched, answering one record for any query. */
class SearchableProvider extends FileMediaProvider {
  static identifier = "searchable"

  /**
   * Answers one record whose name is the search text.
   *
   * @param query - The search.
   * @returns One record and its count.
   */
  async list(query: MediaListQuery): Promise<MediaList> {
    return {
      media: [
        { id: "a.png", url: "http://localhost/a.png", filename: query.q },
      ],
      count: 1,
    }
  }
}

/**
 * Runs the step with a container holding the CMS module.
 *
 * @param query - The search.
 * @param config - The config the CMS module holds; the test config when left out.
 * @returns What the step resolves to.
 */
const runStep = (query: MediaListQuery, config?: Config) => {
  const container = {
    resolve: (name: string) => {
      if (name === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${name}`)
    },
  }
  const invoke = listCmsMediaStep as unknown as (
    input: MediaListQuery,
    context: { container: typeof container }
  ) => Promise<{ output: MediaList }>

  return invoke(query, { container })
}

describe("listCmsMediaStep", () => {
  it("answers the provider's page of records", async () => {
    const config = buildTestConfig()
    config.media = { provider: { resolve: SearchableProvider } }

    const { output } = await runStep(
      { q: "soup", limit: 20, offset: 0 },
      config
    )

    expect(output).toEqual({
      media: [{ id: "a.png", url: "http://localhost/a.png", filename: "soup" }],
      count: 1,
    })
  })

  it("refuses a search when the provider has no list", async () => {
    await expect(runStep({ limit: 20, offset: 0 })).rejects.toMatchObject({
      type: "not_allowed",
      message: 'The media provider "file" does not support search',
    })
  })
})
