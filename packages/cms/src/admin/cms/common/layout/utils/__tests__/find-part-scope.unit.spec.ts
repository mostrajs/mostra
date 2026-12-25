import { findPartScope } from "../find-part-scope"
import { LayoutNodeType } from "../../../../../../shared/layout/constants/layout-node-type"

const pickup = {
  type: LayoutNodeType.COLLAPSIBLE as const,
  label: "Pickup",
  validationScope: true as const,
  fields: ["point", "hours"],
}
const delivery = {
  label: "Delivery",
  validationScope: true as const,
  fields: [pickup, "note", "days"],
}
const scopes = [
  { names: ["title"] },
  { names: ["note", "days"], optional: true as const },
  { names: ["point", "hours"], optional: true as const },
]

describe("findPartScope", () => {
  it("finds the scope of a part, and not the one of a part inside it", () => {
    expect(findPartScope(scopes, delivery)).toBe(scopes[1])
    expect(findPartScope(scopes, pickup)).toBe(scopes[2])
  })

  it("finds the scope of a part whose first field is a slug, and none for a part with a slug alone", () => {
    const withSlug = [...scopes, { names: ["slug"] }]

    expect(
      findPartScope(withSlug, { ...delivery, fields: ["slug", "note", "days"] })
    ).toBe(scopes[1])
    expect(
      findPartScope(withSlug, { ...delivery, fields: ["slug"] })
    ).toBeUndefined()
  })

  it("finds none for a part without the key, even when it has every field of a scope", () => {
    expect(
      findPartScope(scopes, {
        type: LayoutNodeType.GROUP,
        label: "Times",
        fields: ["note", "days"],
      })
    ).toBeUndefined()
  })

  it("finds none for a part that cannot be left empty", () => {
    expect(
      findPartScope([{ names: ["note", "days"] }], delivery)
    ).toBeUndefined()
  })

  it("finds none for a part whose fields are all in parts of their own", () => {
    expect(
      findPartScope(scopes, { ...delivery, fields: [pickup] })
    ).toBeUndefined()
  })
})
