import { findLoopedFocus } from "../find-looped-focus"

const undo = { name: "undo" }
const fullScreen = { name: "full-screen" }
const editableArea = { name: "editable-area" }
const focusables = [undo, fullScreen, editableArea]

describe("findLoopedFocus", () => {
  it("moves Tab from the last element to the first", () => {
    expect(findLoopedFocus(focusables, editableArea, false)).toBe(undo)
  })

  it("moves Shift+Tab from the first element to the last", () => {
    expect(findLoopedFocus(focusables, undo, true)).toBe(editableArea)
  })

  it("leaves Tab between two elements to the browser, in both directions", () => {
    expect(findLoopedFocus(focusables, undo, false)).toBeUndefined()
    expect(findLoopedFocus(focusables, fullScreen, true)).toBeUndefined()
  })

  it("brings the focus back among the elements when it sits elsewhere", () => {
    expect(findLoopedFocus(focusables, { name: "outside" }, false)).toBe(undo)
    expect(findLoopedFocus(focusables, null, true)).toBe(editableArea)
  })

  it("finds nothing without an element to focus", () => {
    expect(findLoopedFocus([], undo, false)).toBeUndefined()
  })
})
