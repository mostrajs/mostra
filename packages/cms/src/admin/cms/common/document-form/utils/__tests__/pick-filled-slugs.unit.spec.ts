import type { Field } from "../../../../../../lib/field/admin-shared/types/field"
import { pickFilledSlugs } from "../pick-filled-slugs"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"

const fields = [
  { name: "title", kind: FieldType.TEXT },
  { name: "slug", kind: FieldType.SLUG },
] as Field[]

describe("pickFilledSlugs", () => {
  it("picks a slug the form saved empty and the document has", () => {
    expect(
      pickFilledSlugs(
        fields,
        { title: "", slug: "" },
        { title: "Soup", slug: "soup-2" }
      )
    ).toEqual({ slug: "soup-2" })
  })

  it("leaves out a slug the form saved, and one the document has not", () => {
    expect(pickFilledSlugs(fields, { slug: "stew" }, { slug: "soup" })).toEqual(
      {}
    )
    expect(pickFilledSlugs(fields, { slug: "" }, { slug: null })).toEqual({})
  })
})
