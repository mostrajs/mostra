import { findFieldInput } from "../find-field-input"

/**
 * Builds an input that draws nothing.
 *
 * @returns The input.
 */
const buildInput = () => () => null

const TextInput = buildInput()
const EditorInput = buildInput()

describe("findFieldInput", () => {
  it("finds a built-in input", () => {
    expect(findFieldInput("text", { text: TextInput }, {})).toBe(TextInput)
  })

  it("finds an input the form adds", () => {
    expect(
      findFieldInput("richtext", { text: TextInput }, { richtext: EditorInput })
    ).toBe(EditorInput)
  })

  it("keeps the built-in input when the form adds one of the same type", () => {
    expect(
      findFieldInput("text", { text: TextInput }, { text: EditorInput })
    ).toBe(TextInput)
  })

  it("finds none for a type no one has an input for", () => {
    expect(findFieldInput("richtext", { text: TextInput }, {})).toBeUndefined()
  })
})
