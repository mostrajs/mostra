import type { FieldConfig } from "../admin-shared/types/field"
import { FieldType } from "../admin-shared/constants/field-type"

const options = [{ value: "easy", label: "Easy" }]

/** A default that fits each type, which the typecheck accepts. */
const fitting: FieldConfig[] = [
  { type: FieldType.TEXT, label: "Text", defaultValue: "Soup" },
  { type: FieldType.TEXTAREA, label: "Text", defaultValue: "Soup" },
  { type: FieldType.URL, label: "Link", defaultValue: "/about" },
  { type: FieldType.NUMBER, label: "Number", defaultValue: 3 },
  { type: FieldType.BOOLEAN, label: "Switch", defaultValue: true },
  { type: FieldType.DATE, label: "Date", defaultValue: "2026-01-31T10:00:00Z" },
  { type: FieldType.TEXT_LIST, label: "List", defaultValue: ["Soup"] },
  { type: FieldType.SELECT, label: "Select", options, defaultValue: "easy" },
  { type: FieldType.COMBOBOX, label: "One", options, defaultValue: "easy" },
  {
    type: FieldType.COMBOBOX,
    label: "Several",
    options,
    multiple: true,
    defaultValue: ["easy"],
  },
]

/** A default of a wrong type, which the typecheck refuses. */
const broken: FieldConfig[] = [
  // @ts-expect-error A number takes no switch.
  { type: FieldType.NUMBER, label: "Number", defaultValue: true },
  // @ts-expect-error A switch takes no number.
  { type: FieldType.BOOLEAN, label: "Switch", defaultValue: 1 },
  // @ts-expect-error A date is a text.
  { type: FieldType.DATE, label: "Date", defaultValue: 1 },
  // @ts-expect-error A list of texts is a list.
  { type: FieldType.TEXT_LIST, label: "List", defaultValue: "Soup" },
  // @ts-expect-error A combobox of one value takes no list.
  { type: FieldType.COMBOBOX, label: "One", options, defaultValue: ["easy"] },
  {
    type: FieldType.COMBOBOX,
    label: "Several",
    options,
    multiple: true,
    // @ts-expect-error A combobox of several values takes a list.
    defaultValue: "easy",
  },
  // @ts-expect-error A slug is built from its source.
  { type: FieldType.SLUG, label: "Slug", from: "title", defaultValue: "soup" },
]

// `yarn typecheck` is the check. This test keeps the file in the run.
describe("the defaultValue of a field's config", () => {
  it("has the type of the field's value", () => {
    expect(fitting).toHaveLength(10)
    expect(broken).toHaveLength(7)
  })
})
