import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildRowModels } from "../build-row-models"

describe("buildRowModels", () => {
  const registry = prepareRegistry(buildTestConfig())
  const post = registry.collections.post

  it("maps the document to its collection and a block to its type", () => {
    const models = buildRowModels(registry, post, [
      { id: "tpost_1", reference: "test_post" },
      { id: "timgtx_1", reference: "test_image_text" },
    ])

    expect(models.tpost_1).toBe(post)
    expect(models.timgtx_1).toBe(registry.blocks.image_text)
  })

  it("leaves out a row whose model the collection does not reach", () => {
    const models = buildRowModels(registry, post, [
      { id: "tgone_1", reference: "test_gone" },
    ])

    expect(models).toEqual({})
  })
})
