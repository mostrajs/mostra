import { formatDocumentErrors, parseDocumentErrors } from "../document-errors"

describe("formatDocumentErrors", () => {
  it("writes one path and message per line, a general error without a path", () => {
    expect(
      formatDocumentErrors([
        { path: "title", message: "Required" },
        { path: "", message: "Invalid input" },
      ])
    ).toBe("title: Required\nInvalid input")
  })

  it("writes a message with line breaks in one line", () => {
    expect(
      formatDocumentErrors([
        { path: "title", message: "Too long.\r\n  Use 60 characters.\n" },
      ])
    ).toBe("title: Too long. Use 60 characters.")
  })

  it("marks with an empty path only a general message that reads as a field's error", () => {
    expect(
      formatDocumentErrors([
        { path: "", message: "title: and description must differ" },
        { path: "", message: "The title and the description must differ" },
      ])
    ).toBe(
      ": title: and description must differ\nThe title and the description must differ"
    )
  })
})

describe("parseDocumentErrors", () => {
  it("reads back the errors formatDocumentErrors writes", () => {
    const errors = [
      { path: "title", message: "Required" },
      { path: "sections.2.title", message: "Use at least 3 characters" },
      { path: "", message: "Invalid input" },
    ]

    expect(parseDocumentErrors(formatDocumentErrors(errors))).toEqual(errors)
  })

  it("reads back a general message that starts as a field's error or as a marked one", () => {
    const errors = [
      { path: "", message: "title: and description must differ" },
      { path: "", message: ": is not allowed in a title" },
    ]

    expect(parseDocumentErrors(formatDocumentErrors(errors))).toEqual(errors)
  })

  it("keeps a line that starts with no dot path as a general error", () => {
    expect(
      parseDocumentErrors("Test recipe with slug: soup, already exists.")
    ).toEqual([
      { path: "", message: "Test recipe with slug: soup, already exists." },
    ])
  })
})
