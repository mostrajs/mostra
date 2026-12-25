import type { AnyField } from "../../../../field/admin-shared/types/field"
import { isEmptyScope } from "../is-empty-scope"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"

/**
 * Builds a field.
 *
 * @param name - Its name.
 * @param overrides - What differs from an optional text.
 * @returns The field.
 */
const buildField = (
  name: string,
  overrides: Partial<AnyField> = {}
): AnyField => ({
  name,
  label: name,
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

const fields = [
  buildField("title"),
  buildField("note"),
  buildField("level", { defaultValue: "easy" }),
  buildField("express", { kind: FieldType.BOOLEAN }),
]
const scope = { names: ["note", "level", "express"] }
const empty = { title: "Soup", note: "", level: "easy", express: false }

describe("isEmptyScope", () => {
  it("is empty with no value, a default and a switch that is off, whatever the fields outside it hold", () => {
    expect(isEmptyScope(scope, fields, empty)).toBe(true)
  })

  it.each([{ note: "Ring" }, { level: "hard" }, { express: true }])(
    "is not empty with %p",
    (value) => {
      expect(isEmptyScope(scope, fields, { ...empty, ...value })).toBe(false)
    }
  )
})
