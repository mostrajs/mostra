import type { FieldConfig } from "../admin-shared/types/field"

const options = [{ value: "easy", label: "Easy" }]

/** A default that fits each type, which the typecheck accepts. */
const fitting: FieldConfig[] = [
  { type: "text", label: "Text", defaultValue: "Soup" },
  { type: "textarea", label: "Text", defaultValue: "Soup" },
  { type: "url", label: "Link", defaultValue: "/about" },
  { type: "number", label: "Number", defaultValue: 3 },
  { type: "boolean", label: "Switch", defaultValue: true },
  { type: "date", label: "Date", defaultValue: "2026-01-31T10:00:00Z" },
  { type: "text_list", label: "List", defaultValue: ["Soup"] },
  { type: "select", label: "Select", options, defaultValue: "easy" },
  { type: "combobox", label: "One", options, defaultValue: "easy" },
  {
    type: "combobox",
    label: "Several",
    options,
    multiple: true,
    defaultValue: ["easy"],
  },
]

/** A default of a wrong type, which the typecheck refuses. */
const broken: FieldConfig[] = [
  // @ts-expect-error A number takes no switch.
  { type: "number", label: "Number", defaultValue: true },
  // @ts-expect-error A switch takes no number.
  { type: "boolean", label: "Switch", defaultValue: 1 },
  // @ts-expect-error A date is a text.
  { type: "date", label: "Date", defaultValue: 1 },
  // @ts-expect-error A list of texts is a list.
  { type: "text_list", label: "List", defaultValue: "Soup" },
  // @ts-expect-error A combobox of one value takes no list.
  { type: "combobox", label: "One", options, defaultValue: ["easy"] },
  {
    type: "combobox",
    label: "Several",
    options,
    multiple: true,
    // @ts-expect-error A combobox of several values takes a list.
    defaultValue: "easy",
  },
  // @ts-expect-error A slug is built from its source.
  { type: "slug", label: "Slug", from: "title", defaultValue: "soup" },
]

// `yarn typecheck` is the check. This test keeps the file in the run.
describe("the defaultValue of a field's config", () => {
  it("has the type of the field's value", () => {
    expect(fitting).toHaveLength(10)
    expect(broken).toHaveLength(7)
  })
})
