import type { Field, FieldKind } from "../../../field/admin-shared/types/field"
import { buildAdminListFilters } from "../build-admin-list-filters"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a field as the registry projects it.
 *
 * @param name - The field's column.
 * @param kind - The field's kind.
 * @returns The field.
 */
const buildField = (name: string, kind: FieldKind): Field => ({
  name,
  kind,
  label: name,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
})

/** A collection's fields, one of each kind the schema reads and one it leaves out. */
const schema = buildAdminListFilters([
  buildField("title", FieldType.TEXT),
  buildField("layout", FieldType.SELECT),
  buildField("related_post_id", FieldType.RELATIONSHIP),
  buildField("featured", FieldType.BOOLEAN),
])

describe("buildAdminListFilters", () => {
  it("reads a select's and a relationship's values as lists, and a boolean as a boolean", () => {
    expect(
      schema.parse({
        layout: "standard",
        related_post_id: ["tpost_1", "tpost_2"],
        featured: "true",
      })
    ).toEqual({
      layout: ["standard"],
      related_post_id: ["tpost_1", "tpost_2"],
      featured: true,
    })
  })

  it("takes no filters at all", () => {
    expect(schema.parse(undefined)).toBeUndefined()
    expect(schema.parse({})).toEqual({})
  })

  it.each<[string, Record<string, unknown>]>([
    ["a field of another kind", { title: "Welcome" }],
    ["a field the collection does not have", { nope: "standard" }],
    ["an empty value", { layout: "" }],
    ["an empty list", { layout: [] }],
    ["a boolean that is no boolean", { featured: "maybe" }],
  ])("refuses %s", (_name, filters) => {
    expect(schema.safeParse(filters).success).toBe(false)
  })
})
