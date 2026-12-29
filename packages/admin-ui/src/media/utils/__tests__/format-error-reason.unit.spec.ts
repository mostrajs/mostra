import { formatErrorReason } from "../format-error-reason"

describe("formatErrorReason", () => {
  it("ends the message of an error with a period", () => {
    expect(
      formatErrorReason(new Error('The file type "image/gif" is not allowed'))
    ).toBe('The file type "image/gif" is not allowed.')
  })

  it("keeps the punctuation a message ends with", () => {
    expect(formatErrorReason(new Error("An unknown error occurred."))).toBe(
      "An unknown error occurred."
    )
  })

  it.each([new Error(""), new Error("  "), "refused", null, undefined])(
    "gives nothing for an error without a message, such as %p",
    (error) => {
      expect(formatErrorReason(error)).toBeUndefined()
    }
  )
})
