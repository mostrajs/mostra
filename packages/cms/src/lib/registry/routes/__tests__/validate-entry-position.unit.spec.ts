import { validateEntryPosition } from "../validate-entry-position"

const WHERE = 'admin "routes" route "recipes" collection "recipe"'

describe("validateEntryPosition", () => {
  it.each(["main", "side"])("accepts the column %s", (position) => {
    expect(() => validateEntryPosition(position, WHERE)).not.toThrow()
  })

  it("rejects any other column", () => {
    expect(() => validateEntryPosition("top", WHERE)).toThrow(
      `${WHERE} "position" must be main or side`
    )
  })
})
