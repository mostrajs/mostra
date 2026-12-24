import { formatGeneratedMethodName } from "../format-generated-method-name"

describe("formatGeneratedMethodName", () => {
  it("puts the model's key in the plural after the verb", () => {
    expect(formatGeneratedMethodName("list", "TestPost")).toBe("listTestPosts")
  })

  it("keeps a verb of two words in camelCase", () => {
    expect(formatGeneratedMethodName("softDelete", "TestCard")).toBe(
      "softDeleteTestCards"
    )
  })
})
