import type { Field } from "../../../field/types/field"
import { listStoreColumns } from "../list-store-columns"

/**
 * Builds a text field as the registry projects it.
 *
 * @param name - The field's column.
 * @param hidden - Whether the store leaves it out.
 * @returns The field.
 */
const buildField = (name: string, hidden?: true): Field => ({
  name,
  kind: "text",
  label: name,
  searchable: false,
  nullable: true,
  ...(hidden && { store: { hidden } }),
})

const FIELDS = [
  buildField("title"),
  buildField("notes", true),
  buildField("slug"),
]

describe("listStoreColumns", () => {
  it("answers the document's columns, metadata and the public fields of a model with metadata", () => {
    expect(listStoreColumns(FIELDS, true)).toEqual([
      "id",
      "mostra_published_at",
      "updated_at",
      "metadata",
      "title",
      "slug",
    ])
  })

  it("leaves metadata out for a model without it", () => {
    expect(listStoreColumns(FIELDS, false)).toEqual([
      "id",
      "mostra_published_at",
      "updated_at",
      "title",
      "slug",
    ])
  })
})
