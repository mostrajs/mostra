import { listChangedNames } from "../list-changed-names"

describe("listChangedNames", () => {
  it("names the changed values alone", () => {
    expect(
      listChangedNames(
        { title: "Stew", note: "Hot" },
        { title: "Soup", note: "Hot" },
        {}
      )
    ).toEqual(["title"])
  })

  it("compares by content: a date, a list and a block", () => {
    const buildValues = () => ({
      cooked_at: new Date("2026-12-01T10:00:00.000Z"),
      labels: ["hot"],
      sections: [{ id: "blk_1", mostra_block_type: "step", heading: "Cut" }],
    })

    expect(listChangedNames(buildValues(), buildValues(), {})).toEqual([])
  })

  it.each([
    ["", null],
    [undefined, ""],
    [[], null],
  ])("takes %p for the same empty value as %p", (value, saved) => {
    expect(listChangedNames({ title: value }, { title: saved }, {})).toEqual([])
  })

  it("names a value the editor emptied, and a switch turned off", () => {
    expect(
      listChangedNames(
        { title: "", vegan: false },
        { title: "Soup", vegan: true },
        {}
      )
    ).toEqual(["title", "vegan"])
  })

  it("leaves out a slug the form filled while none is stored", () => {
    expect(
      listChangedNames({ slug: "soup" }, { slug: "" }, { slug: "soup" })
    ).toEqual([])
  })

  it("names a slug the editor typed over the one the form filled", () => {
    expect(
      listChangedNames({ slug: "my-soup" }, { slug: "" }, { slug: "soup" })
    ).toEqual(["slug"])
  })

  it("names a slug the form filled in place of a stored one the editor emptied", () => {
    expect(
      listChangedNames({ slug: "stew" }, { slug: "soup" }, { slug: "stew" })
    ).toEqual(["slug"])
  })
})
