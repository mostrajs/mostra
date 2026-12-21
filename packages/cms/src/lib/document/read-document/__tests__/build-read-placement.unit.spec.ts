import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadPlacement } from "../build-read-placement"

const registry = prepareRegistry(buildTestConfig())

describe("buildReadPlacement", () => {
  it("lists the collection's media fields, its areas, and every block type they reach with its media fields", () => {
    const placement = buildReadPlacement(registry, registry.collections.post)

    expect(placement.mediaFields.map(({ name }) => name)).toEqual([
      "cover",
      "gallery",
    ])
    expect(placement.areas.map(({ name }) => name)).toEqual(["sections"])
    expect(
      placement.blocks.map(({ slug, areas, mediaFields: fields }) => ({
        slug,
        areas: areas.map(({ name }) => name),
        fields: fields.map(({ name }) => name),
      }))
    ).toEqual([
      { slug: "card_grid", areas: ["items"], fields: [] },
      { slug: "image_text", areas: [], fields: ["image"] },
      { slug: "card", areas: [], fields: [] },
    ])
  })

  it("lists the rich text fields of the collection and of each block type apart from the media fields", () => {
    const placement = buildReadPlacement(registry, registry.collections.post)

    expect(placement.richTextFields.map(({ name }) => name)).toEqual(["body"])
    expect(
      placement.blocks.map(({ slug, mediaFields: fields, richTextFields }) => ({
        slug,
        fields: fields.map(({ name }) => name),
        richTextFields: richTextFields.map(({ name }) => name),
      }))
    ).toEqual([
      { slug: "card_grid", fields: [], richTextFields: [] },
      { slug: "image_text", fields: ["image"], richTextFields: ["body"] },
      { slug: "card", fields: [], richTextFields: [] },
    ])
  })

  it("holds no functions, as it travels between steps", () => {
    const placement = buildReadPlacement(registry, registry.collections.post)

    expect(JSON.parse(JSON.stringify(placement))).toEqual(placement)
  })
})
