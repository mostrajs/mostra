import type { Field } from "../../../field/admin-shared/types/field"
import { buildStoreColumns } from "../build-store-columns"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a text field as the registry projects it.
 *
 * @param name - The field's column.
 * @param hidden - Whether the store leaves it out.
 * @returns The field.
 */
const buildField = (name: string, hidden?: true): Field => ({
  name,
  kind: FieldType.TEXT,
  label: name,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...(hidden && { store: { hidden } }),
})

const FIELDS = [
  buildField("title"),
  buildField("notes", true),
  buildField("slug"),
]

describe("buildStoreColumns", () => {
  it("answers the document's columns, its status, metadata and the public fields by default, for a model with metadata", () => {
    expect(buildStoreColumns(FIELDS, true).defaults).toEqual([
      "id",
      "mostra_status",
      "mostra_published_at",
      "updated_at",
      "metadata",
      "title",
      "slug",
    ])
  })

  it("leaves metadata out for a model without it", () => {
    expect(buildStoreColumns(FIELDS, false).defaults).toEqual([
      "id",
      "mostra_status",
      "mostra_published_at",
      "updated_at",
      "title",
      "slug",
    ])
  })

  it("allows the authorship beside the defaults, and never a hidden field", () => {
    const { defaults, allowed } = buildStoreColumns(FIELDS, true)

    expect(allowed).toEqual([
      ...defaults,
      "mostra_created_by",
      "mostra_updated_by",
    ])
    expect(allowed).not.toContain("notes")
  })
})
