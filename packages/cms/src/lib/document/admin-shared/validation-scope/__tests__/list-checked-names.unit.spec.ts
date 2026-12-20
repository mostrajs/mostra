import { listCheckedNames } from "../list-checked-names"

const scopes = [
  { names: ["title", "subtitle"] },
  { names: ["note", "days"] },
  { names: ["faq", "questions"] },
]

describe("listCheckedNames", () => {
  it("lists every name of the scope a changed name is in", () => {
    expect(listCheckedNames(scopes, ["note"])).toEqual(["note", "days"])
  })

  it("lists each touched scope once, whatever the number of its changed names", () => {
    expect(
      listCheckedNames(scopes, ["questions", "title", "subtitle"])
    ).toEqual(["title", "subtitle", "faq", "questions"])
  })

  it("lists nothing for no change and for a name no scope has", () => {
    expect(listCheckedNames(scopes, [])).toEqual([])
    expect(listCheckedNames(scopes, ["unknown"])).toEqual([])
  })
})
