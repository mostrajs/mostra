import { listPageValues } from "../list-page-values"
import type { DocumentRow } from "../../../../../workflows/cms/types/document"
import { DocumentStatus } from "../../../../../lib/collection/admin-shared"

/**
 * Builds a page's document with one field.
 *
 * @param id - The document's id.
 * @param value - The field's value.
 * @returns The document.
 */
const buildDocument = (id: string, value: unknown): DocumentRow => ({
  id,
  mostra_status: DocumentStatus.PUBLISHED,
  updated_at: "2026-11-23",
  target_id: value,
})

describe("listPageValues", () => {
  it("lists each value once, in the page's order, leaving empty values out", () => {
    expect(
      listPageValues(
        [
          buildDocument("a", "page_2"),
          buildDocument("b", null),
          buildDocument("c", "page_1"),
          buildDocument("d", "page_2"),
          buildDocument("e", ""),
        ],
        "target_id"
      )
    ).toEqual(["page_2", "page_1"])
  })

  it("takes a list field's values apart", () => {
    expect(
      listPageValues(
        [buildDocument("a", ["x", "y"]), buildDocument("b", ["y", "z"])],
        "target_id"
      )
    ).toEqual(["x", "y", "z"])
  })
})
