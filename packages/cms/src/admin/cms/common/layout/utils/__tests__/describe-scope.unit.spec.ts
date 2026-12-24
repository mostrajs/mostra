import type { Field } from "../../../../../../lib/field/admin-shared/types/field"
import { describeScope } from "../describe-scope"
import { FieldRequired } from "../../../../../../shared/field/constants/field-required"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"

/**
 * Builds a field as the Admin gets it.
 *
 * @param name - Its name, which its label repeats.
 * @param overrides - What differs from an optional text.
 * @returns The field.
 */
const buildField = (name: string, overrides: Partial<Field> = {}): Field => ({
  name,
  label: `The ${name}`,
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

const fields = [
  buildField("title", { required: FieldRequired.ALWAYS }),
  buildField("note"),
  buildField("days", {
    kind: FieldType.NUMBER,
    required: FieldRequired.ALWAYS,
  }),
  buildField("express", {
    kind: FieldType.BOOLEAN,
    required: FieldRequired.ALWAYS,
  }),
  buildField("summary", { required: FieldRequired.PUBLISH }),
]
const scope = {
  names: ["note", "days", "express", "summary"],
  optional: true as const,
}
const empty = { title: "Soup", note: "", days: null, express: false }

describe("describeScope", () => {
  it("requires an empty scope's fields at a publish only, or never without drafts", () => {
    expect(describeScope({ fields, drafts: true }, scope, empty)).toMatchObject(
      { required: "publish", isIncomplete: false }
    )
    expect(
      describeScope({ fields, drafts: false }, scope, empty)
    ).toMatchObject({ required: undefined, isIncomplete: false })
  })

  it.each([true, false])(
    "requires them always once something is filled in, with drafts %p",
    (drafts) => {
      expect(
        describeScope({ fields, drafts }, scope, { ...empty, note: "Ring" })
      ).toMatchObject({ required: "always", isIncomplete: true })
      expect(
        describeScope({ fields, drafts }, scope, { ...empty, express: true })
      ).toMatchObject({ required: "always", isIncomplete: true })
    }
  )

  it("is empty while its filled fields have their defaults", () => {
    const withDefault = fields.map((field) =>
      field.name === "note" ? { ...field, defaultValue: "Ring" } : field
    )

    expect(
      describeScope({ fields: withDefault, drafts: true }, scope, {
        ...empty,
        note: "Ring",
      })
    ).toMatchObject({ required: "publish", isIncomplete: false })
    expect(
      describeScope({ fields: withDefault, drafts: true }, scope, {
        ...empty,
        note: "Knock",
      })
    ).toMatchObject({ required: "always", isIncomplete: true })
  })

  it("is complete once every field a save requires is filled in, whatever a publish needs", () => {
    expect(
      describeScope({ fields, drafts: true }, scope, { ...empty, days: 0 })
    ).toMatchObject({ required: "always", isIncomplete: false })
  })

  it("names the fields a save requires by their labels, without a switch", () => {
    expect(
      describeScope({ fields, drafts: true }, scope, empty).requiredLabels
    ).toEqual(["The days"])
  })

  it("names none when the scope has one field", () => {
    expect(
      describeScope(
        { fields, drafts: true },
        { names: ["days"], optional: true },
        empty
      ).requiredLabels
    ).toEqual([])
  })
})
