import { prepareLiveFields } from "../prepare-live-fields"
import type { Field } from "../../admin-shared/types/field"

/**
 * Builds a text field.
 *
 * @param overrides - What the test sets on it.
 * @returns The field.
 */
const buildField = (overrides: Partial<Field> = {}): Field => ({
  name: "title",
  kind: "text",
  label: "Title",
  searchable: false,
  translatable: false,
  nullable: true,
  ...overrides,
})

describe("prepareLiveFields", () => {
  it("requires at every save a field that a publish requires", () => {
    expect(prepareLiveFields([buildField({ required: "publish" })])).toEqual([
      buildField({ required: "always" }),
    ])
  })

  it("keeps a field that is always required and one that may stay empty", () => {
    const fields = [buildField({ required: "always" }), buildField()]

    expect(prepareLiveFields(fields)).toEqual(fields)
  })

  it("leaves the fields it was given unchanged, as collections share a block type", () => {
    const field = buildField({ required: "publish" })

    prepareLiveFields([field])

    expect(field.required).toBe("publish")
  })
})
