import type { Field } from "../../../../../lib/field/admin-shared/types/field"
import { buildFieldDefaults } from "../../../common/field/utils/build-field-defaults"
import { isSectionComplete } from "../is-section-complete"
import { FieldRequired } from "../../../../../shared/field/constants/field-required"
import { FieldType } from "../../../../../lib/config/admin-shared/constants/field-type"

const title: Field = {
  name: "title",
  label: "Title",
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  required: FieldRequired.ALWAYS,
}
const note: Field = {
  name: "note",
  label: "Note",
  kind: FieldType.TEXT,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
}
const days: Field = {
  name: "days",
  label: "Days",
  kind: FieldType.NUMBER,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  required: FieldRequired.ALWAYS,
}
const featured: Field = {
  name: "featured",
  label: "Featured",
  kind: FieldType.BOOLEAN,
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  required: FieldRequired.ALWAYS,
}
const columns = { name: "columns", label: "Columns", blocks: ["card"] }

describe("isSectionComplete", () => {
  it("needs every required field, and no other", () => {
    const card = { fields: [title, note], areas: [] }
    const scopes = [{ names: ["title", "note"] }]

    expect(isSectionComplete(card, scopes, { title: "", note: "Hi" })).toBe(
      false
    )
    expect(isSectionComplete(card, scopes, { title: "Help", note: "" })).toBe(
      true
    )
  })

  it.each([null, false, true])(
    "needs nothing more for a required switch stored as %p",
    (value) => {
      const card = { fields: [title, featured], areas: [] }
      const scopes = [{ names: ["title", "featured"] }]

      expect(
        isSectionComplete(card, scopes, { title: "Help", featured: value })
      ).toBe(true)
    }
  )

  it("needs a required field of an optional scope only while the scope is filled in part", () => {
    const card = { fields: [title, note, days], areas: [] }
    const scopes = [
      { names: ["title"] },
      { names: ["note", "days"], optional: true as const },
    ]

    expect(
      isSectionComplete(card, scopes, { title: "Help", note: null, days: null })
    ).toBe(true)
    expect(
      isSectionComplete(card, scopes, { title: "Help", note: "Hi", days: null })
    ).toBe(false)
    expect(
      isSectionComplete(card, scopes, { title: "Help", note: "Hi", days: 0 })
    ).toBe(true)
  })

  it("needs no required field of an optional scope that has only its defaults", () => {
    const fields = [{ ...note, defaultValue: "Hi" }, days]
    const scopes = [{ names: ["note", "days"], optional: true as const }]

    expect(
      isSectionComplete(
        { fields, areas: [] },
        scopes,
        buildFieldDefaults(fields)
      )
    ).toBe(true)
  })

  it("needs nothing more before the first save when the required field has a default", () => {
    const fields = [{ ...title, defaultValue: "Our shop" }, note]
    const scopes = [{ names: ["title", "note"] }]

    expect(
      isSectionComplete(
        { fields, areas: [] },
        scopes,
        buildFieldDefaults(fields)
      )
    ).toBe(true)
  })

  it("needs as many blocks in an area as its minRows, none before the first save", () => {
    const scopes = [{ names: ["columns"] }]
    const card = { fields: [], areas: [{ ...columns, minRows: 1 }] }

    expect(isSectionComplete(card, scopes, {})).toBe(false)
    expect(
      isSectionComplete(card, scopes, { columns: [{ id: "tcard_01" }] })
    ).toBe(true)
    expect(
      isSectionComplete({ fields: [], areas: [columns] }, scopes, {})
    ).toBe(true)
  })
})
