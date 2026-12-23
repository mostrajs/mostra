import { VERSION_COLUMNS } from "../../constants/version-columns"
import { listVersionColumns } from "../list-version-columns"

describe("listVersionColumns", () => {
  it("lists the columns without the snapshot by default", () => {
    expect(listVersionColumns()).toEqual(VERSION_COLUMNS)
  })

  it("adds the snapshot when asked for", () => {
    expect(listVersionColumns(true)).toEqual([...VERSION_COLUMNS, "snapshot"])
  })
})
