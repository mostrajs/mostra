import { formatNodeName } from "../format-node-name"

describe("formatNodeName", () => {
  it("names a node by its type with an article, and tabs without one", () => {
    expect(formatNodeName("row")).toBe("a row")
    expect(formatNodeName("tabs")).toBe("tabs")
  })

  it("names a node whose type a JS config left out", () => {
    expect(formatNodeName(undefined)).toBe("a undefined")
  })
})
