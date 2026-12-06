import { model } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { Config } from "../../../../lib/config/types/config"
import { validateConfigTables } from "../validate-config-tables"

/**
 * Runs the loader as Medusa does at start.
 *
 * @param config - The config in the plugin options.
 * @returns The loader's promise.
 */
const runLoader = (config?: Config) =>
  validateConfigTables({ container: {} as never, options: { config } })

describe("validateConfigTables", () => {
  it("lets Medusa start with a config whose tables have names of their own", async () => {
    await expect(runLoader(buildTestConfig())).resolves.toBeUndefined()
  })

  it("stops the start on a table under the prefix of Mostra's packages", async () => {
    const config = buildTestConfig()
    config.collections[0].model = model.define("mostra_recipe", {
      id: model.id({ prefix: "mrec" }).primaryKey(),
    })

    await expect(runLoader(config)).rejects.toThrow(
      'the table "mostra_recipe" of MostraRecipe starts with "mostra_"'
    )
  })

  it("lets Medusa start with a config that has another problem", async () => {
    const config = buildTestConfig()
    config.collections[0].slug = "Bad-Slug"

    await expect(runLoader(config)).resolves.toBeUndefined()
  })

  it("lets Medusa start without a config", async () => {
    await expect(runLoader()).resolves.toBeUndefined()
  })
})
