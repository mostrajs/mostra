import { listCheckedNames } from "../list-checked-names"

const scopes = [
  { names: ["title", "subtitle"] },
  { names: ["announcement", "days"] },
  { names: ["footer", "columns"] },
]

describe("listCheckedNames", () => {
  it("lists every name of the scope a changed name is in", () => {
    expect(listCheckedNames(scopes, ["announcement"])).toEqual([
      "announcement",
      "days",
    ])
  })

  it("lists each touched scope once, whatever the number of its changed names", () => {
    expect(listCheckedNames(scopes, ["columns", "title", "subtitle"])).toEqual([
      "title",
      "subtitle",
      "footer",
      "columns",
    ])
  })

  it("lists nothing for no change and for a name no scope has", () => {
    expect(listCheckedNames(scopes, [])).toEqual([])
    expect(listCheckedNames(scopes, ["unknown"])).toEqual([])
  })
})
