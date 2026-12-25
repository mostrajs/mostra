import type { UseFormReturn } from "react-hook-form"
import { ColumnPosition } from "../../../../../../shared/layout/constants/column-position"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import type { DocumentFormValues } from "../../../types/document-form"
import { parseDocumentErrors } from "../../../../../../lib/document/admin-shared/schema/document-errors"
import { applyServerErrors } from "../apply-server-errors"
import { listErrorLines } from "../list-error-lines"

const collection = {
  admin: {
    sections: [
      {
        key: "main",
        label: "Main",
        position: ColumnPosition.MAIN,
        fields: ["title"],
      },
      {
        key: "seo",
        label: "SEO",
        position: ColumnPosition.SIDE,
        fields: ["slug"],
      },
    ],
  },
  fields: [
    { name: "title", label: "Title" },
    { name: "slug", label: "Address" },
  ],
  areas: [],
} as unknown as ClientCollection

/**
 * Shows a message's errors on a form of the title alone.
 *
 * @param message - The error's message.
 * @returns The lines for a toast, and the errors the form got.
 */
const showErrors = (message: string) => {
  const setError = jest.fn()
  const form = { setError } as unknown as UseFormReturn<DocumentFormValues>
  const errors = parseDocumentErrors(message)

  applyServerErrors(form, errors, ["title"])

  return { lines: listErrorLines(errors, ["title"], collection), setError }
}

describe("applyServerErrors and listErrorLines", () => {
  it("shows an error at a field of the form, and no line for a toast", () => {
    const { lines, setError } = showErrors("title: Required")

    expect(lines).toEqual([])
    expect(setError).toHaveBeenCalledWith("document.title", {
      type: "server",
      message: "Required",
    })
  })

  it("names by its labels the place of an error at a field the form does not show", () => {
    const { lines, setError } = showErrors("slug: Use lowercase letters")

    expect(lines).toEqual(["SEO, Address: Use lowercase letters"])
    expect(setError).not.toHaveBeenCalled()
  })

  it("gives a general message that starts with a field's name as a line, not to the field", () => {
    const { lines, setError } = showErrors(
      ": title: and description must differ"
    )

    expect(lines).toEqual(["title: and description must differ"])
    expect(setError).not.toHaveBeenCalled()
  })

  it("keeps the path no field has, and a message without a path as it is", () => {
    expect(
      showErrors("removed: Unknown field\nThe document is locked").lines
    ).toEqual(["removed: Unknown field", "The document is locked"])
  })
})
