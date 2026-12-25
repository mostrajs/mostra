import { model } from "@medusajs/framework/utils"
import type { InferTypeOf } from "@medusajs/framework/types"
import { collectionColumns } from "../collection-columns"
import { DOCUMENT_COLUMN_TYPES } from "../../constants/document-columns"
import { DocumentStatus } from "../.."

/**
 * Parses columns as a model holds them.
 *
 * @param columns - The columns, by name.
 * @returns Each column's parsed form.
 */
const parseColumns = (
  columns: Record<string, { parse: (name: string) => unknown }>
) => Object.entries(columns).map(([name, column]) => column.parse(name))

describe("collectionColumns", () => {
  it("gives the same columns as the ones written by hand", () => {
    expect(parseColumns(collectionColumns())).toEqual(
      parseColumns({
        mostra_status: model.enum(["draft", "published"]).default("draft"),
        mostra_published_at: model.dateTime().nullable(),
        mostra_created_by: model.text().nullable(),
        mostra_updated_by: model.text().nullable(),
      })
    )
  })

  it("gives every column the plugin checks on a collection, and no other", () => {
    expect(parseColumns(collectionColumns())).toEqual(
      Object.entries(DOCUMENT_COLUMN_TYPES).map(([fieldName, name]) =>
        expect.objectContaining({
          fieldName,
          dataType: expect.objectContaining({ name }),
        })
      )
    )
  })

  it("makes new columns at each call, so an index on one stays there", () => {
    const indexed = collectionColumns()
    indexed.mostra_status.index("IDX_own")

    expect(parseColumns(indexed)).not.toEqual(parseColumns(collectionColumns()))
  })

  it("keeps the status's choices in the model's type", () => {
    const Page = model.define("test_page", {
      id: model.id({ prefix: "tpage" }).primaryKey(),
      ...collectionColumns(),
    })
    const status: InferTypeOf<typeof Page>["mostra_status"] =
      DocumentStatus.PUBLISHED
    // @ts-expect-error A status outside the two is refused.
    const other: InferTypeOf<typeof Page>["mostra_status"] = "archived"

    expect([status, other]).toHaveLength(2)
  })
})
