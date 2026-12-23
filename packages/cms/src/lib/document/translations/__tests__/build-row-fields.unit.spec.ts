import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildRowFields } from "../build-row-fields"

describe("buildRowFields", () => {
  const registry = prepareRegistry(buildTestConfig())
  const post = registry.collections.post

  it("maps the document to the collection's fields and a block to its type's", () => {
    const fields = buildRowFields(registry, post, [
      { id: "tpost_1", reference: "test_post" },
      { id: "timgtx_1", reference: "test_image_text" },
    ])

    expect(fields.tpost_1).toBe(post.fields)
    expect(fields.timgtx_1).toBe(registry.blocks.image_text.fields)
  })

  it("leaves out a row whose model the collection does not reach", () => {
    const fields = buildRowFields(registry, post, [
      { id: "tgone_1", reference: "test_gone" },
    ])

    expect(fields).toEqual({})
  })
})
