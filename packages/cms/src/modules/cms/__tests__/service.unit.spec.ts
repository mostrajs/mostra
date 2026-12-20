import type { Logger, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../lib/__tests__/fixtures"
import type { Config } from "../../../lib/config/types/config"
import { FileMediaProvider } from "../../../lib/media-provider/file-media-provider"
import CmsModuleService from "../service"

/**
 * Builds the service on a config, with a logger whose calls a test reads.
 *
 * @param config - The config the project passes to the plugin, or none.
 * @returns The service and its logger.
 */
const buildService = (config?: Config) => {
  const logger = { error: jest.fn() }
  const service = new CmsModuleService(
    { logger: logger as unknown as Logger },
    { config }
  )

  return { service, logger }
}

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

  return config
}

describe("CmsModuleService", () => {
  describe("getRegistry", () => {
    it("builds the registry from the config on the first call, and keeps it", async () => {
      const { service } = buildService(buildTestConfig())

      const registry = await service.getRegistry()

      expect(registry.collections.recipe.key).toBe("TestRecipe")
      expect(await service.getRegistry()).toBe(registry)
    })

    it("builds the registry once for two calls at once", async () => {
      const { service } = buildService(buildTestConfig())
      const build = jest.spyOn(
        service as unknown as { buildRegistry_: () => unknown },
        "buildRegistry_"
      )

      const [first, second] = await Promise.all([
        service.getRegistry(),
        service.getRegistry(),
      ])

      expect(first).toBe(second)
      expect(build).toHaveBeenCalledTimes(1)
    })

    it("refuses every call without a config, and logs it once", async () => {
      const { service, logger } = buildService()

      for (let call = 0; call < 2; call++) {
        await expect(service.getRegistry()).rejects.toMatchObject({
          type: MedusaError.Types.UNEXPECTED_STATE,
          message: "The CMS plugin was registered without a config",
        })
      }
      expect(logger.error).toHaveBeenCalledTimes(1)
    })

    it("answers every call with the config's error, and logs it once", async () => {
      const config = buildTestConfig()
      config.maxDepth = 0
      const { service, logger } = buildService(config)

      for (let call = 0; call < 2; call++) {
        await expect(service.getRegistry()).rejects.toThrow(
          "maxDepth: needs a positive whole number"
        )
      }
      expect(logger.error).toHaveBeenCalledTimes(1)
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining("maxDepth: needs a positive whole number")
      )
    })
  })

  describe("getCollection", () => {
    it("answers the registry and a registered collection", async () => {
      const { service } = buildService(buildTestConfig())

      const { registry, collection } = await service.getCollection("recipe")

      expect(registry).toBe(await service.getRegistry())
      expect(collection.slug).toBe("recipe")
      expect(collection.key).toBe("TestRecipe")
    })

    it("refuses an unknown slug with NOT_FOUND", async () => {
      const { service } = buildService(buildTestConfig())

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
      const { service } = buildService(config)
      const container = {} as MedusaContainer

      const provider = await service.buildMediaProvider(container)

      expect(provider).toBeInstanceOf(FileMediaProvider)
      expect(provider).toMatchObject({
        container,
        options: { maxFileSize: 2048 },
      })
    })

    it("creates a new provider for each call", async () => {
      const { service } = buildService(buildTestConfig())
      const container = {} as MedusaContainer

      expect(await service.buildMediaProvider(container)).not.toBe(
        await service.buildMediaProvider(container)
      )
    })

    it("refuses a config without a media provider", async () => {
      const { service } = buildService(buildConfigWithoutMedia())

      await expect(
        service.buildMediaProvider({} as MedusaContainer)
      ).rejects.toMatchObject({
        type: MedusaError.Types.NOT_ALLOWED,
        message: "The CMS config names no media provider",
      })
    })
  })
})
