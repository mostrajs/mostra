import { validateSingletonEntry } from "../validate-singleton-entry"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"

const WHERE = 'admin "routes" route "site_settings" collection "site_settings"'

describe("validateSingletonEntry", () => {
  it("accepts an entry that gives no list's key", () => {
    expect(() =>
      validateSingletonEntry(
        { collection: "site_settings", key: "main" },
        WHERE
      )
    ).not.toThrow()
  })

  it("rejects an entry that gives a list's keys, and names them", () => {
    expect(() =>
      validateSingletonEntry(
        {
          collection: "site_settings",
          position: ColumnPosition.SIDE,
          pageSize: 10,
        },
        WHERE
      )
    ).toThrow(
      `${WHERE} is a singleton, whose sections keep their own columns and headings and which has no table: leave position, pageSize out`
    )
  })
})
