import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { listTranslatableFields } from "../list-translatable-fields"

describe("listTranslatableFields", () => {
  const registry = prepareRegistry(buildTestConfig())

  it("lists the fields the column and the settings allow, for the collection and every block it reaches", () => {
    const fields = listTranslatableFields(registry, registry.collections.post, {
      test_post: ["title", "slug"],
      test_card_grid: ["title"],
    })

    expect(fields).toEqual({
      test_post: ["title"],
      test_card_grid: ["title"],
      test_image_text: [],
      test_card: [],
    })
  })

  it("lists none for a model the settings leave out", () => {
    const fields = listTranslatableFields(
      registry,
      registry.collections.post,
      {}
    )

    expect(Object.values(fields).flat()).toEqual([])
  })
})
