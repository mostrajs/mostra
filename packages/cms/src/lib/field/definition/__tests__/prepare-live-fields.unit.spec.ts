import { prepareLiveFields } from "../prepare-live-fields"
import type { Field } from "../../admin-shared/types/field"
import { FieldRequired } from "../../../../shared/field/constants/field-required"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds a text field.
 *
 * @param overrides - What the test sets on it.
 * @returns The field.
 */
const buildField = (overrides: Partial<Field> = {}): Field => ({
  name: "title",
  kind: FieldType.TEXT,
  label: "Title",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

describe("prepareLiveFields", () => {
  it("requires at every save a field that a publish requires", () => {
    expect(
      prepareLiveFields([buildField({ required: FieldRequired.PUBLISH })])
    ).toEqual([buildField({ required: FieldRequired.ALWAYS })])
  })

  it("keeps a field that is always required and one that may stay empty", () => {
    const fields = [
      buildField({ required: FieldRequired.ALWAYS }),
      buildField(),
    ]

    expect(prepareLiveFields(fields)).toEqual(fields)
  })

  it("leaves the fields it was given unchanged, as collections share a block type", () => {
    const field = buildField({ required: FieldRequired.PUBLISH })

    prepareLiveFields([field])

    expect(field.required).toBe("publish")
  })
})
