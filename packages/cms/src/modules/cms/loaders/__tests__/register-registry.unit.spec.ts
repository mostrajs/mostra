import { createContainer } from "@medusajs/framework/awilix"
import type { Logger, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, model } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { collectionColumns } from "../../../../lib/collection/columns/collection-columns"
import type { Config } from "../../../../lib/config/types/config"
import type { Registry } from "../../../../lib/registry"
import { registerRegistry } from "../register-registry"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"

/**
 * Runs the loader as Medusa does at start, on a container and a logger a test reads.
 *
 * @param config - The config in the plugin options, or none.
 * @returns The loader's promise, the container and the logger.
 */
const runLoader = (config?: Config) => {
  const container = createContainer() as unknown as MedusaContainer
  const logger = { error: jest.fn(), info: jest.fn() }
  const loading = registerRegistry({
    container,
    options: { config },
    logger: logger as unknown as Logger,
  })

  return { loading, container, logger }
}

describe("registerRegistry", () => {
  it("registers the registry built from the config", async () => {
    const { loading, container, logger } = runLoader(buildTestConfig())

    await loading

    const registry = container.resolve<Registry>("registry")
    expect(registry.collections.post.key).toBe("TestPost")
    expect(logger.error).not.toHaveBeenCalled()
  })

  it("logs under the prefix that the config is valid, with its collections and block types", async () => {
    const { loading, container, logger } = runLoader(buildTestConfig())

    await loading

    const registry = container.resolve<Registry>("registry")
    const collections = Object.keys(registry.collections).length
    const blocks = Object.keys(registry.blocks).length
    expect(logger.info).toHaveBeenCalledWith(
      `[cms] The CMS config is valid: ${collections} collections, ${blocks} block types`
    )
  })

  it("logs no valid config when the config breaks a rule", async () => {
    const config = buildTestConfig()
    config.maxDepth = 0
    const { loading, logger } = runLoader(config)

    await expect(loading).rejects.toThrow()
    expect(logger.info).not.toHaveBeenCalled()
  })

  it("stops the start on a config that breaks a rule, and logs the rule under the prefix", async () => {
    const config = buildTestConfig()
    config.maxDepth = 0
    const { loading, logger } = runLoader(config)

    await expect(loading).rejects.toThrow(
      "maxDepth: needs a positive whole number"
    )
    expect(logger.error).toHaveBeenCalledWith(
      "[cms] The CMS config is invalid: maxDepth: needs a positive whole number"
    )
  })

  it("stops the start on a table under the prefix of Mostra's packages", async () => {
    // One collection without areas, so the table's name is the config's only problem.
    const config: Config = {
      module: "testContent",
      collections: [
        {
          slug: "page",
          model: model.define("mostra_page", {
            id: model.id({ prefix: "mpage" }).primaryKey(),
            title: model.text().nullable(),
            ...collectionColumns(),
          }),
          labels: { singular: "Page", plural: "Pages" },
          fields: { title: { type: FieldType.TEXT, label: "Title" } },
          admin: {
            sections: [{ key: "page", label: "Page", fields: ["title"] }],
          },
        },
      ],
    }
    const { loading } = runLoader(config)

    await expect(loading).rejects.toThrow(
      'collection "page": the table "mostra_page" of MostraPage starts with "mostra_"'
    )
  })

  it("stops the start without a config, and logs it under the prefix", async () => {
    const { loading, logger } = runLoader()

    await expect(loading).rejects.toMatchObject({
      type: MedusaError.Types.UNEXPECTED_STATE,
      message: "The CMS plugin was registered without a config",
    })
    expect(logger.error).toHaveBeenCalledWith(
      "[cms] The CMS plugin was registered without a config"
    )
  })
})
