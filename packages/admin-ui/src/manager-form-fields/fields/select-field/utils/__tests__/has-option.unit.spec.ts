import { hasOption } from "../has-option"

const MATTE = { value: "matte", label: "Matte" }
const GLOSS = { value: "gloss", label: "Gloss" }

describe("hasOption", () => {
  it("finds a value among the options", () => {
    expect(hasOption([MATTE, GLOSS], "gloss")).toBe(true)
  })

  it("finds a value in a group of options", () => {
    const groups = [
      { groupName: "Flat", options: [MATTE] },
      { groupName: "Shiny", options: [GLOSS] },
    ]

    expect(hasOption(groups, "gloss")).toBe(true)
  })

  it("does not take a group's name for a value", () => {
    expect(hasOption([{ groupName: "Shiny", options: [GLOSS] }], "Shiny")).toBe(
      false
    )
  })

  it("finds nothing when no option has the value", () => {
    expect(hasOption([MATTE], "gloss")).toBe(false)
    expect(hasOption([], "gloss")).toBe(false)
  })
})
