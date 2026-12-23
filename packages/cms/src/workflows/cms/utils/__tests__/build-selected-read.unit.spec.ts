import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { buildSelectedRead } from "../build-selected-read"

const registry = prepareRegistry(buildTestConfig())

describe("buildSelectedRead", () => {
  it("reads only the selected columns, without areas or a context", () => {
    const read = buildSelectedRead(registry, registry.collections.post, [
      "title",
    ])

    expect(read.fields.sort()).toEqual(["id", "title"])
    expect(read.withAreas).toBe(false)
    expect(read.selection?.columns).toEqual(["id", "title"])
    expect(read).not.toHaveProperty("context")
  })

  it("reads areas when the fields name one", () => {
    const read = buildSelectedRead(registry, registry.collections.post, [
      "sections.card_grid.title",
    ])

    expect(read.withAreas).toBe(true)
  })

  it("adds the context that reads only the published documents of a selected relation", () => {
    const read = buildSelectedRead(registry, registry.collections.post, [
      "tags.name",
    ])

    expect(read.context).toBeDefined()
  })
})
