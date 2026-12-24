import { model } from "@medusajs/framework/utils"
import { TestArea, TestCardGrid, TestPost } from "../../__tests__/fixtures"
import type { DmlModel } from "../../config/admin-shared/types/content-type"
import { describeModel } from "../describe-model"
import { validateColumnNames } from "../validate-column-names"

/**
 * Defines a model with the given columns and relations beside its id.
 *
 * @param columns - The columns and relations.
 * @returns The model.
 */
const defineModel = (columns: Record<string, any>): DmlModel =>
  model.define("test_doc", {
    id: model.id({ prefix: "tdoc" }).primaryKey(),
    ...columns,
  }) as unknown as DmlModel

/**
 * Checks a model's names.
 *
 * @param entity - The model.
 * @param known - The names with the prefix it may have.
 * @returns The check, to call.
 */
const check =
  (entity: DmlModel, known: string[] = []) =>
  () =>
    validateColumnNames(describeModel(entity), known, 'collection "doc"')

describe("validateColumnNames", () => {
  it("accepts the names the plugin reads on each kind of model", () => {
    expect(
      check(TestPost, [
        "mostra_status",
        "mostra_published_at",
        "mostra_created_by",
        "mostra_updated_by",
        "mostra_areas",
      ])
    ).not.toThrow()
    expect(check(TestCardGrid, ["mostra_rank", "mostra_area"])).not.toThrow()
    expect(check(TestArea, ["mostra_name", "mostra_parent_id"])).not.toThrow()
  })

  it("accepts the same names without the prefix, as they are the project's", () => {
    const own = [
      "status",
      "published_at",
      "created_by",
      "updated_by",
      "rank",
      "name",
      "parent_id",
      "area_id",
      "block_type",
      "allowed",
      "mostra",
      "content_mostra_note",
    ]

    expect(
      check(
        defineModel(
          Object.fromEntries(own.map((name) => [name, model.text().nullable()]))
        )
      )
    ).not.toThrow()
  })

  it("refuses a column the plugin does not read on the model, naming both", () => {
    expect(
      check(
        defineModel({
          mostra_status: model.text(),
          mostra_rank: model.number(),
        }),
        ["mostra_status"]
      )
    ).toThrow(
      'The CMS config is invalid: collection "doc": "mostra_rank" of TestDoc starts with "mostra_", a prefix that belongs to Mostra. Give it a name of your own'
    )
  })

  it("refuses a relation, whose foreign key would take the prefix too", () => {
    expect(
      check(
        defineModel({
          mostra_post: model.belongsTo(() => TestPost, {
            mappedBy: "docs" as never,
          }),
        })
      )
    ).toThrow('"mostra_post" of TestDoc')
  })

  it("refuses a column the plugin reads marked translatable", () => {
    const entity = defineModel({
      title: model.text().translatable().nullable(),
      mostra_created_by: model.text().translatable().nullable(),
    })

    expect(check(entity, ["mostra_created_by"])).toThrow(
      'collection "doc": "mostra_created_by" of TestDoc is managed by the CMS, so it cannot be translatable'
    )
  })

  it("accepts a translatable column of the project's own", () => {
    const entity = defineModel({
      title: model.text().translatable().nullable(),
      mostra_created_by: model.text().nullable(),
    })

    expect(check(entity, ["mostra_created_by"])).not.toThrow()
  })
})
