import { formatAreaCountMessage } from "../format-area-count-message"

describe("formatAreaCountMessage", () => {
  it("counts one block in the singular and more in the plural", () => {
    expect(formatAreaCountMessage("minRows", 1)).toBe("Add at least 1 block")
    expect(formatAreaCountMessage("maxRows", 3)).toBe("Keep at most 3 blocks")
  })
})
