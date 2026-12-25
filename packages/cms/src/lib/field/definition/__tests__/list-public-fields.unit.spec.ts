import type { Field } from "../../admin-shared/types/field"
import { listPublicFields } from "../list-public-fields"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a text field as the registry projects it.
 *
 * @param name - The field's column.
 * @param store - The field's `store` config, if any.
 * @returns The field.
 */
const buildField = (name: string, store?: Field["store"]): Field => ({
  name,
  kind: FieldType.TEXT,
  label: name,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...(store && { store }),
})

describe("listPublicFields", () => {
  it("keeps the fields the store may answer, in their order, and leaves out a hidden one", () => {
    expect(
      listPublicFields([
        buildField("title"),
        buildField("notes", { hidden: true }),
        buildField("vegan", { filterable: true }),
        buildField("slug"),
      ])
    ).toEqual(["title", "vegan", "slug"])
  })

  it("answers an empty list for no fields", () => {
    expect(listPublicFields([])).toEqual([])
  })
})
