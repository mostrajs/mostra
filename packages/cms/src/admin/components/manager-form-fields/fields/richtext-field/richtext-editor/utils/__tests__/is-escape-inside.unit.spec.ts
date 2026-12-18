import { isEscapeInside } from "../is-escape-inside"

/**
 * Builds a stand-in for a DOM node that holds the given nodes, as the unit tests run without a DOM.
 *
 * @param children - The nodes it contains.
 * @returns The stand-in, typed as a node.
 */
const buildContainingNode = (...children: object[]): Node =>
  ({
    contains: (other: unknown) => children.includes(other as object),
  }) as unknown as Node

const editableArea = {} as Node
const toolbarButton = {} as Node
const popoverInput = {} as Node
const wrapper = buildContainingNode(editableArea, toolbarButton)

describe("isEscapeInside", () => {
  it("answers yes for Escape in the editable area or on a toolbar button", () => {
    expect(isEscapeInside("Escape", editableArea, wrapper)).toBe(true)
    expect(isEscapeInside("Escape", toolbarButton, wrapper)).toBe(true)
  })

  it("answers no for Escape outside the wrapper, such as in a popover's portal", () => {
    expect(isEscapeInside("Escape", popoverInput, wrapper)).toBe(false)
  })

  it("answers no for any other key inside the wrapper", () => {
    expect(isEscapeInside("Enter", editableArea, wrapper)).toBe(false)
    expect(isEscapeInside("Esc", editableArea, wrapper)).toBe(false)
  })

  it("answers no without a target or a mounted wrapper", () => {
    expect(isEscapeInside("Escape", null, wrapper)).toBe(false)
    expect(isEscapeInside("Escape", editableArea, null)).toBe(false)
  })
})
