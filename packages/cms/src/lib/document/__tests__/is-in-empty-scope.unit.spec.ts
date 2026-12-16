import type { AnyField } from "../../field/types/field"
import { isInEmptyScope } from "../is-in-empty-scope"

const fields: AnyField[] = [
  {
    name: "title",
    label: "Title",
    kind: "text",
    searchable: false,
    nullable: true,
  },
  {
    name: "note",
    label: "Note",
    kind: "text",
    searchable: false,
    nullable: true,
  },
  {
    name: "express",
    label: "Express",
    kind: "boolean",
    searchable: false,
    nullable: true,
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

  it("tells no field of a scope that is not optional", () => {
    expect(isInEmptyScope(scopes, fields, "title", { title: "" })).toBe(false)
  })
})
