import { findOwnErrorMessage } from "../find-own-error-message"

describe("findOwnErrorMessage", () => {
  it("finds the message of the error itself", () => {
    expect(findOwnErrorMessage({ type: "server", message: "Required" })).toBe(
      "Required"
    )
  })

  it("finds nothing when `message` is the error of a field with that name", () => {
    expect(
      findOwnErrorMessage({ message: { type: "server", message: "Required" } })
    ).toBeUndefined()
  })

  it("finds nothing without an error", () => {
    expect(findOwnErrorMessage(undefined)).toBeUndefined()
    expect(findOwnErrorMessage(null)).toBeUndefined()
  })
})
