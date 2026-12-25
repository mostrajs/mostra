import type { AnyField } from "../../../../field/admin-shared/types/field"
import { isInEmptyScope } from "../is-in-empty-scope"
import { FieldType } from "../../../../config/admin-shared/constants/field-type"

const fields: AnyField[] = [
  {
    name: "title",
    label: "Title",
    kind: FieldType.TEXT,
    searchable: false,
    translatable: false,
    nullable: true,
    multiline: false,
  },
  {
    name: "note",
    label: "Note",
    kind: FieldType.TEXT,
    searchable: false,
    translatable: false,
    nullable: true,
    multiline: false,
  },
  {
    name: "express",
    label: "Express",
    kind: FieldType.BOOLEAN,
    searchable: false,
    translatable: false,
    nullable: true,
    multiline: false,
  },
]
const scopes = [
  { names: ["title"] },
  { names: ["note", "express"], optional: true as const },
]

describe("isInEmptyScope", () => {
  it("tells an optional scope with every field empty, a switch that is off included", () => {
    expect(
      isInEmptyScope(scopes, fields, "note", { note: "", express: false })
    ).toBe(true)
  })

  it("tells no scope with a filled field", () => {
    expect(
      isInEmptyScope(scopes, fields, "note", { note: "", express: true })
    ).toBe(false)
  })

  it("tells a scope whose fields have their defaults or are empty, and none with another value", () => {
    const level: AnyField = {
      name: "level",
      label: "Level",
      kind: FieldType.SELECT,
      searchable: false,
      translatable: false,
      nullable: false,
      multiline: false,
      defaultValue: "easy",
    }
    const withLevel = [{ names: ["note", "level"], optional: true as const }]

    expect(
      isInEmptyScope(withLevel, [...fields, level], "note", {
        note: "",
        level: "easy",
      })
    ).toBe(true)
    expect(
      isInEmptyScope(withLevel, [...fields, level], "note", {
        note: "",
        level: "hard",
      })
    ).toBe(false)
  })

  it("takes a switch with the default on as empty, on or off", () => {
    const switchedOn = fields.map((field) =>
      field.name === "express" ? { ...field, defaultValue: true } : field
    )

    for (const express of [true, false]) {
      expect(
        isInEmptyScope(scopes, switchedOn, "note", { note: "", express })
      ).toBe(true)
    }
  })

  it("tells no field of a scope that is not optional", () => {
    expect(isInEmptyScope(scopes, fields, "title", { title: "" })).toBe(false)
  })
})
