import { validateSingletonEntry } from "../validate-singleton-entry"

const WHERE = 'admin "routes" route "settings" collection "settings"'

describe("validateSingletonEntry", () => {
  it("accepts an entry that gives no list's key", () => {
    expect(() =>
      validateSingletonEntry({ collection: "settings", key: "main" }, WHERE)
    ).not.toThrow()
  })

  it("rejects an entry that gives a list's keys, and names them", () => {
    expect(() =>
      validateSingletonEntry(
        { collection: "settings", position: "side", pageSize: 10 },
        WHERE
      )
    ).toThrow(
      `${WHERE} is a singleton, whose sections keep their own columns and headings and which has no table: leave position, pageSize out`
    )
  })
})
