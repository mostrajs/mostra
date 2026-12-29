import { findFieldErrorMessage } from "../find-field-error-message"

describe("findFieldErrorMessage", () => {
  it("finds the field's own message before the ones of its items", () => {
    expect(
      findFieldErrorMessage({
        0: { type: "server", message: "Unknown value" },
        type: "server",
        message: "Keep at most 3",
      })
    ).toBe("Keep at most 3")
  })

  it("finds the message at the root of a list before the ones of its items", () => {
    expect(
      findFieldErrorMessage({
        0: { type: "custom", message: "Unknown value" },
        root: { type: "custom", message: "Keep at most 3" },
      })
    ).toBe("Keep at most 3")
  })

  it("finds the first message of the items, past those without an error", () => {
    const errors: unknown[] = []
    errors[2] = { type: "custom", message: "Unknown value" }
    errors[3] = { type: "custom", message: "Too long" }

    expect(findFieldErrorMessage(errors)).toBe("Unknown value")
  })

  it("does not read the field's element, which `ref` holds", () => {
    expect(
      findFieldErrorMessage({ ref: { message: "Not an error" } })
    ).toBeUndefined()
  })

  it("finds nothing without an error", () => {
    expect(findFieldErrorMessage(undefined)).toBeUndefined()
    expect(findFieldErrorMessage([])).toBeUndefined()
  })
})
