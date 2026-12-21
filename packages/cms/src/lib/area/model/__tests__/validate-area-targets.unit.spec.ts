import type { ModelRelation } from "../../../model"
import { validateAreaTargets } from "../validate-area-targets"

/**
 * Builds a relation to the area model, with the parts the check reads.
 *
 * @param target - The DML name of the model it points at.
 * @returns The relation.
 */
const buildRelation = (target: string): ModelRelation =>
  ({ name: "mostra_areas", type: "hasMany", target }) as ModelRelation

describe("validateAreaTargets", () => {
  it("accepts relations that point at one model", () => {
    expect(() =>
      validateAreaTargets([
        buildRelation("TestArea"),
        buildRelation("TestArea"),
      ])
    ).not.toThrow()
  })

  it("accepts no relations, as nothing in the config holds areas", () => {
    expect(() => validateAreaTargets([])).not.toThrow()
  })

  it("rejects relations that point at more than one model, and names them", () => {
    expect(() =>
      validateAreaTargets([
        buildRelation("TestArea"),
        buildRelation("OtherArea"),
      ])
    ).toThrow(
      'area: the "mostra_areas" and "mostra_area" relations point at more than one model: TestArea, OtherArea'
    )
  })
})
