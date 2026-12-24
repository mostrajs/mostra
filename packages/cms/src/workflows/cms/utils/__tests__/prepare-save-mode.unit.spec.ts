import { prepareSaveMode } from "../prepare-save-mode"

describe("prepareSaveMode", () => {
  it("checks a save of a collection with drafts for its shape", () => {
    expect(prepareSaveMode(true)).toBe("shape")
  })

  it("checks a save of a collection without drafts as a publish", () => {
    expect(prepareSaveMode(false)).toBe("publish")
  })
})
