import { validateEntryPosition } from "../validate-entry-position"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"

const WHERE = 'admin "routes" route "posts" collection "post"'

describe("validateEntryPosition", () => {
  it.each(Object.values(ColumnPosition))(
    "accepts the column %s",
    (position) => {
      expect(() => validateEntryPosition(position, WHERE)).not.toThrow()
    }
  )

  it("rejects any other column", () => {
    expect(() => validateEntryPosition("top", WHERE)).toThrow(
      `${WHERE} "position" must be main or side`
    )
  })
})
