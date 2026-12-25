import { model } from "@medusajs/framework/utils"
import { areaColumns } from "../area-columns"
import { AREA_COLUMN_TYPES } from "../../constants/area-column-types"

/**
 * Parses columns as a model holds them.
 *
 * @param columns - The columns, by name.
 * @returns Each column's parsed form.
 */
const parseColumns = (
  columns: Record<string, { parse: (name: string) => unknown }>
) => Object.entries(columns).map(([name, column]) => column.parse(name))

describe("areaColumns", () => {
  it("gives the same columns as the ones written by hand", () => {
    expect(parseColumns(areaColumns())).toEqual(
      parseColumns({
        mostra_name: model.text(),
        mostra_parent_id: model.text().nullable(),
      })
    )
  })

  it("gives every column the plugin checks on the area model, and no other", () => {
    expect(parseColumns(areaColumns())).toEqual([
      ...Object.entries(AREA_COLUMN_TYPES).map(([fieldName, name]) =>
        expect.objectContaining({
          fieldName,
          dataType: expect.objectContaining({ name }),
        })
      ),
      expect.objectContaining({
        fieldName: "mostra_parent_id",
        dataType: expect.objectContaining({ name: "text" }),
        nullable: true,
      }),
    ])
  })

  it("makes new columns at each call, so an index on one stays there", () => {
    const indexed = areaColumns()
    indexed.mostra_name.index("IDX_own")

    expect(parseColumns(indexed)).not.toEqual(parseColumns(areaColumns()))
  })
})
