import { validateTableFilters } from "../validate-table-filters"
import type { TableConfig } from "../../../config/admin-shared/types/table"
import type { CollectionConfig } from "../../../config/admin-shared/types/collection"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/** A collection with a field of each kind the check reads; only `fields` matters to it. */
const collection = {
  slug: "post",
  fields: {
    title: { type: FieldType.TEXT, label: "Title" },
    featured: { type: FieldType.BOOLEAN, label: "Featured" },
    layout: {
      type: FieldType.SELECT,
      label: "Layout",
      options: [{ value: "standard", label: "Standard" }],
    },
    related_post_id: {
      type: FieldType.RELATIONSHIP,
      relationTo: "post",
      label: "Related",
    },
    order: { type: FieldType.BOOLEAN, label: "Ordered" },
  },
} as unknown as CollectionConfig

/**
 * Builds a table that filters by the given fields.
 *
 * @param filters - The table's filters.
 * @returns The table.
 */
const buildTable = (filters: unknown): TableConfig =>
  ({ columns: [{ field: "title" }], filters }) as TableConfig

/**
 * Runs the check and returns its error message.
 *
 * @param table - The table.
 * @returns The message, or an empty text when the check passed.
 */
const findErrorMessage = (table: TableConfig): string => {
  try {
    validateTableFilters(table, collection, 'collection "post"', "table")
    return ""
  } catch (error) {
    return (error as Error).message
  }
}

describe("validateTableFilters", () => {
  it("takes select and boolean fields, and a table without filters", () => {
    expect(findErrorMessage(buildTable(["featured", "layout"]))).toBe("")
    expect(findErrorMessage(buildTable(undefined))).toBe("")
  })

  it.each<[string, unknown, string]>([
    ["no list", "featured", "table filters needs a list of fields"],
    [
      "no field",
      ["nope"],
      'table filter [0] "nope" is no select or boolean field',
    ],
    [
      "a text field",
      ["title"],
      'table filter [0] "title" is no select or boolean field',
    ],
    [
      "a relationship, which waits for the picker",
      ["related_post_id"],
      'table filter [0] "related_post_id" is no select or boolean field',
    ],
    [
      "a field named after a parameter of the table",
      ["order"],
      'table filter [0] "order" shares its name with a parameter of the table',
    ],
    [
      "a field twice",
      ["featured", "featured"],
      'table filters "featured" twice',
    ],
  ])("refuses %s", (_name, filters, message) => {
    expect(findErrorMessage(buildTable(filters))).toContain(message)
  })
})
