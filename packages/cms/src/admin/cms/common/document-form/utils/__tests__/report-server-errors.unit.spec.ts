import { toast } from "@medusajs/ui"
import { ColumnPosition } from "../../../../../../shared/layout/constants/column-position"
import type { UseFormReturn } from "react-hook-form"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import type { DocumentFormValues } from "../../../types/document-form"
import { reportServerErrors } from "../report-server-errors"

jest.mock("@medusajs/ui", () => ({ toast: { error: jest.fn() } }))

const collection = {
  admin: {
    sections: [
      {
        key: "seo",
        label: "SEO",
        position: ColumnPosition.SIDE,
        fields: ["slug"],
      },
    ],
  },
  fields: [{ name: "slug", label: "Address" }],
  areas: [],
} as unknown as ClientCollection

/**
 * Reports a refused save on a form of the title alone.
 *
 * @param message - The error's message.
 * @returns The mock that gets the form's errors.
 */
const reportErrors = (message: string) => {
  const setError = jest.fn()

  reportServerErrors({
    form: { setError } as unknown as UseFormReturn<DocumentFormValues>,
    message,
    shownNames: ["title"],
    collection,
    title: "Could not save the document",
  })

  return setError
}

describe("reportServerErrors", () => {
  beforeEach(() => jest.clearAllMocks())

  it("shows a toast also when every error is on a field of the form", () => {
    expect(reportErrors("title: Required")).toHaveBeenCalledTimes(1)
    expect(toast.error).toHaveBeenCalledWith("Could not save the document", {
      description: undefined,
    })
  })

  it("lists in the toast the errors no field of the form shows", () => {
    expect(
      reportErrors("slug: Use lowercase letters\nThe document is locked")
    ).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith("Could not save the document", {
      description:
        "SEO, Address: Use lowercase letters\nThe document is locked",
    })
  })
})
