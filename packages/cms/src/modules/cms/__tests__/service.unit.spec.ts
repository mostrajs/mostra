import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../lib/__tests__/fixtures"
import type {
  LayoutSectionConfig,
  LayoutTabsConfig,
} from "../../../lib/config/admin-shared/types/layout"
import type { Config } from "../../../lib/config/types/config"
import { FileMediaProvider } from "../../../lib/media-provider/file-media-provider"
import { prepareRegistry } from "../../../lib/registry/definition/prepare-registry"
import CmsModuleService from "../service"

/**
 * Builds the service on a config, with the registry the module's loader builds from it.
 *
 * @param config - The config the project passes to the plugin.
 * @returns The service.
 */
const buildService = (config: Config) =>
  new CmsModuleService({ registry: prepareRegistry(config) }, { config })

/**
 * Builds the test config without a media provider, and without the fields and the section that need
 * one.
 *
 * @returns The config.
 */
const buildConfigWithoutMedia = (): Config => {
  const config = buildTestConfig()

  delete config.media
  delete config.collections[0].fields!.cover
  delete config.collections[0].fields!.gallery
  // The media section holds only those two fields, so it goes with them.
  config.collections[0].admin.sections =
    config.collections[0].admin.sections.filter(({ key }) => key !== "media")
  delete config.blocks![1].fields!.image
  delete config.blocks!.find(({ slug }) => slug === "hero")!.fields!.image
  // A page's sharing image sits alone in a collapsible of its SEO tab, which goes with it.
  const page = config.collections.find(({ slug }) => slug === "page")!
  const [tabs] = (page.admin.sections[0] as LayoutSectionConfig)
    .fields as LayoutTabsConfig[]
  delete page.fields!.og_image
  tabs.tabs[1].fields = tabs.tabs[1].fields.filter(
    (item) => typeof item === "string"
  )

  return config
}

describe("CmsModuleService", () => {
  describe("getRegistry", () => {
    it("answers the registry the module's loader built", async () => {
      const registry = prepareRegistry(buildTestConfig())
      const service = new CmsModuleService(
        { registry },
        { config: buildTestConfig() }
      )

      expect(await service.getRegistry()).toBe(registry)
    })
  })

  describe("getCollection", () => {
    it("answers the registry and a registered collection", async () => {
      const service = buildService(buildTestConfig())

      const { registry, collection } = await service.getCollection("post")

      expect(registry).toBe(await service.getRegistry())
      expect(collection.slug).toBe("post")
      expect(collection.key).toBe("TestPost")
    })

    it("refuses an unknown slug with NOT_FOUND", async () => {
      const service = buildService(buildTestConfig())

      await expect(service.getCollection("nope")).rejects.toMatchObject({
        type: MedusaError.Types.NOT_FOUND,
        message: 'Collection "nope" was not found',
      })
    })
  })

  describe("buildMediaProvider", () => {
    it("creates the config's provider with the caller's container and the config's options", async () => {
      const config = buildTestConfig()
      config.media = {
        provider: {
          resolve: FileMediaProvider,
          options: { maxFileSize: 2048 },
        },
      }
      const service = buildService(config)
      const container = {} as MedusaContainer

      const provider = await service.buildMediaProvider(container)

      expect(provider).toBeInstanceOf(FileMediaProvider)
      expect(provider).toMatchObject({
        container,
        options: { maxFileSize: 2048 },
      })
    })

    it("creates a new provider for each call", async () => {
      const service = buildService(buildTestConfig())
      const container = {} as MedusaContainer

      expect(await service.buildMediaProvider(container)).not.toBe(
        await service.buildMediaProvider(container)
      )
    })

    it("refuses a config without a media provider", async () => {
      const service = buildService(buildConfigWithoutMedia())

      await expect(
        service.buildMediaProvider({} as MedusaContainer)
      ).rejects.toMatchObject({
        type: MedusaError.Types.NOT_ALLOWED,
        message: "The CMS config names no media provider",
      })
    })
  })

  describe("findLatestVersionId", () => {
    it("reads the latest version of the stream by its keys alone", async () => {
      const service = buildService(buildTestConfig())
      const list = jest
        .spyOn(service, "listMostraCmsVersions")
        .mockResolvedValue([{ id: "cmsver_2" }] as never)

      expect(
        await service.findLatestVersionId({
          collection: "post",
          document_id: "tpost_1",
          locale: null,
          snapshot: {},
        } as never)
      ).toBe("cmsver_2")
      expect(list).toHaveBeenCalledWith(
        {
          collection: "post",
          document_id: "tpost_1",
          locale: null,
          latest: true,
        },
        { select: ["id"], take: 1 }
      )
    })

    it("answers null for a stream without versions", async () => {
      const service = buildService(buildTestConfig())

      jest.spyOn(service, "listMostraCmsVersions").mockResolvedValue([])

      expect(
        await service.findLatestVersionId({
          collection: "post",
          document_id: "tpost_1",
          locale: "de-DE",
        })
      ).toBeNull()
    })
  })

  describe("updateLatestVersion", () => {
    it("takes the flag from one version before it gives it to the other", async () => {
      const service = buildService(buildTestConfig())
      const update = jest
        .spyOn(service, "updateMostraCmsVersions")
        .mockResolvedValue(undefined as never)

      await service.updateLatestVersion({ from: "cmsver_5", to: "cmsver_3" })

      expect(update.mock.calls).toEqual([
        [{ id: "cmsver_5", latest: false }],
        [{ id: "cmsver_3", latest: true }],
      ])
    })

    it("skips a side that is null", async () => {
      const service = buildService(buildTestConfig())
      const update = jest
        .spyOn(service, "updateMostraCmsVersions")
        .mockResolvedValue(undefined as never)

      await service.updateLatestVersion({ from: null, to: "cmsver_3" })

      expect(update.mock.calls).toEqual([[{ id: "cmsver_3", latest: true }]])
    })
  })
})
