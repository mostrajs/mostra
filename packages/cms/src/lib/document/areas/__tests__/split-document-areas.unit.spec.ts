import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { splitDocumentAreas } from "../split-document-areas"

const { post } = prepareRegistry(buildTestConfig()).collections

describe("splitDocumentAreas", () => {
  it("takes the areas the document holds out of its values", () => {
    const sections = [{ mostra_block_type: "card_grid", title: "Chop" }]

    expect(splitDocumentAreas(post, { title: "Soup", sections })).toEqual({
      ownValues: { title: "Soup" },
      areas: { sections },
    })
  })

  it("leaves an area the document does not hold out of the areas", () => {
    expect(splitDocumentAreas(post, { title: "Soup" })).toEqual({
      ownValues: { title: "Soup" },
      areas: {},
    })
  })
})
