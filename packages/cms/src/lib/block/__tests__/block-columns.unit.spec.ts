import { model } from "@medusajs/framework/utils"
import { blockColumns } from "../block-columns"
import { BLOCK_COLUMN_TYPES } from "../constants/block-column-types"

/**
 * Parses columns as a model holds them.
 *
 * @param columns - The columns, by name.
 * @returns Each column's parsed form.
 */
const parseColumns = (
  columns: Record<string, { parse: (name: string) => unknown }>
) => Object.entries(columns).map(([name, column]) => column.parse(name))

describe("blockColumns", () => {
  it("gives the same columns as the ones written by hand", () => {
    expect(parseColumns(blockColumns())).toEqual(
      parseColumns({
        mostra_rank: model.number().default(0),
      })
    )
  })

  it("gives every column the plugin checks on a block type, and no other", () => {
    expect(parseColumns(blockColumns())).toEqual(
      Object.entries(BLOCK_COLUMN_TYPES).map(([fieldName, name]) =>
        expect.objectContaining({
          fieldName,
          dataType: expect.objectContaining({ name }),
        })
      )
    )
  })

  it("makes new columns at each call, so an index on one stays there", () => {
    const indexed = blockColumns()
    indexed.mostra_rank.index("IDX_own")

    expect(parseColumns(indexed)).not.toEqual(parseColumns(blockColumns()))
  })
})
