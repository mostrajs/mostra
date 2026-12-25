import { dependencies } from "../../../package.json"

const LEXICAL_PACKAGES = Object.keys(dependencies).filter(
  (name) => name === "lexical" || name.startsWith("@lexical/")
)

describe("the entries a storefront imports", () => {
  beforeEach(() => {
    jest.resetModules()

    for (const name of LEXICAL_PACKAGES) {
      // Virtual, as @lexical/react has no root entry. Its other entries load `lexical`, which throws.
      jest.doMock(
        name,
        () => {
          throw new Error(`${name} was loaded`)
        },
        { virtual: true }
      )
    }
  })

  it("would fail if one loaded Lexical", () => {
    expect(LEXICAL_PACKAGES).toContain("lexical")
    expect(() => require("lexical")).toThrow("lexical was loaded")
  })

  it.each([
    ["./shared", "../index"],
    ["./shared/renderers/react", "../renderers/react"],
  ])("%s loads no Lexical", (_entry, path) => {
    expect(() => require(path)).not.toThrow()
  })
})
