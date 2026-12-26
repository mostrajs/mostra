import { isDocument } from "../is-document"

describe("isDocument", () => {
  it("is true for an object whose root is a root node with children", () => {
    expect(isDocument({ root: { type: "root", children: [] } })).toBe(true)
  })

  it.each([
    ["null", null],
    ["a text", '{"root":{"type":"root","children":[]}}'],
    ["an object without a root", {}],
    ["a root of another type", { root: { type: "paragraph", children: [] } }],
    ["a root without children", { root: { type: "root" } }],
  ])("is false for %s", (_name, value) => {
    expect(isDocument(value)).toBe(false)
  })
})
