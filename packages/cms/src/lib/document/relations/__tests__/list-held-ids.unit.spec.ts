import { listHeldIds } from "../list-held-ids"

describe("listHeldIds", () => {
  it("lists a belongsTo's one id", () => {
    expect(listHeldIds("trec_1")).toEqual(["trec_1"])
  })

  it("lists each id of a manyToMany's list, without an empty one", () => {
    expect(listHeldIds(["ttag_1", "", "ttag_2"])).toEqual(["ttag_1", "ttag_2"])
  })

  it.each([[undefined], [null], [""], [[]], [1]])(
    "lists no id for %p",
    (value) => {
      expect(listHeldIds(value)).toEqual([])
    }
  )
})
