import { model } from "@medusajs/framework/utils"
import type { Config } from "../../../config/types/config"
import { buildTestConfig } from "../../../__tests__/fixtures"
import { validateTableNames } from "../validate-table-names"

type DefineName = string | { name: string; tableName: string }

/**
 * Builds a config of one collection with an area and one block type, over tables of the given names.
 *
 * @param names - The names to change.
 * @returns The config.
 */
const buildConfig = ({
  collection = "content_page",
  area = "content_area",
  block = "content_block",
}: {
  collection?: DefineName
  area?: DefineName
  block?: DefineName
} = {}): Config => {
  // `define` infers the model from a literal name, which these are not.
  const define = model.define as (name: DefineName, schema: any) => any
  const Page = define.call(model, collection, {
    id: model.id({ prefix: "tpage" }).primaryKey(),
    mostra_areas: model.hasMany(() => Area, { mappedBy: "page" }),
  })
  const Area = define.call(model, area, {
    id: model.id({ prefix: "tarea" }).primaryKey(),
    page: model.belongsTo(() => Page, { mappedBy: "mostra_areas" }).nullable(),
    blocks: model.hasMany(() => Block, { mappedBy: "mostra_area" }),
  })
  const Block = define.call(model, block, {
    id: model.id({ prefix: "tblock" }).primaryKey(),
    mostra_area: model.belongsTo(() => Area, { mappedBy: "blocks" }),
  })

  return {
    module: "testContent",
    collections: [
      {
        slug: "page",
        model: Page,
        labels: { singular: "Page", plural: "Pages" },
        areas: { content: { label: "Content", blocks: ["text"] } },
        admin: { sections: [] },
      },
    ],
    blocks: [
      {
        slug: "text",
        model: Block,
        labels: { singular: "Text", plural: "Texts" },
      },
    ],
  }
}

describe("validateTableNames", () => {
  it("accepts the test config", () => {
    expect(() => validateTableNames(buildTestConfig())).not.toThrow()
  })

  it.each<[string, Parameters<typeof buildConfig>[0], string]>([
    [
      "a collection",
      { collection: "mostra_page" },
      'collection "page": the table "mostra_page" of MostraPage',
    ],
    [
      "a block type",
      { block: "mostra_text" },
      'block "text": the table "mostra_text" of MostraText',
    ],
    [
      "the area model",
      { area: "mostra_area" },
      'area: the table "mostra_area" of MostraArea',
    ],
  ])("refuses the prefix on %s, naming the model", (_, names, problem) => {
    expect(() => validateTableNames(buildConfig(names))).toThrow(
      `The CMS config is invalid: ${problem} starts with "mostra_", a prefix that belongs to Mostra. Give the table a name of your own`
    )
  })

  it.each<[string, DefineName]>([
    ["in PascalCase, which Medusa writes in snake_case", "MostraPage"],
    ["set apart from its name", { name: "page", tableName: "mostra_page" }],
    ["in a schema of its own", "content.mostra_page"],
  ])("refuses a table %s", (_, collection) => {
    expect(() => validateTableNames(buildConfig({ collection }))).toThrow(
      'the table "mostra_page"'
    )
  })

  it.each(["mostra", "mostrapage", "content_mostra_page"])(
    "accepts the table %s, which does not start with the prefix",
    (collection) => {
      expect(() =>
        validateTableNames(buildConfig({ collection }))
      ).not.toThrow()
    }
  )

  it("leaves a model that is not a DML model to the registry", () => {
    const config = buildConfig()
    config.collections[0].model = {} as never

    expect(() => validateTableNames(config)).not.toThrow()
  })
})
