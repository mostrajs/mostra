import { findOptionalScope } from "../find-optional-scope"

const scopes = [
  { names: ["title"] },
  { names: ["note", "days"], optional: true as const },
  { names: ["point"], optional: true as const },
]

describe("findOptionalScope", () => {
  it("finds the optional scope that has any of the names", () => {
    expect(findOptionalScope(scopes, ["days"])).toBe(scopes[1])
    expect(findOptionalScope(scopes, ["title", "point"])).toBe(scopes[2])
  })

  it("finds none for a name of a scope that is not optional, an unknown name and no name", () => {
    expect(findOptionalScope(scopes, ["title"])).toBeUndefined()
    expect(findOptionalScope(scopes, ["unknown"])).toBeUndefined()
    expect(findOptionalScope(scopes, [])).toBeUndefined()
  })
})
