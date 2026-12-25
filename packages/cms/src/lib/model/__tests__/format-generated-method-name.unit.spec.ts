import { formatGeneratedMethodName } from "../format-generated-method-name"
import { GeneratedMethodVerb } from "../constants/generated-method-verb"

describe("formatGeneratedMethodName", () => {
  it("puts the model's key in the plural after the verb", () => {
    expect(
      formatGeneratedMethodName(GeneratedMethodVerb.LIST, "TestPost")
    ).toBe("listTestPosts")
  })

  it("keeps a verb of two words in camelCase", () => {
    expect(
      formatGeneratedMethodName(GeneratedMethodVerb.SOFT_DELETE, "TestCard")
    ).toBe("softDeleteTestCards")
  })
})
