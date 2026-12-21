import { buildTestConfig } from "../../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../../../lib/registry/definition/prepare-registry"
import { buildDocumentFieldSections } from "../build-document-field-sections"

/**
 * Prepares the test post as the Admin receives it.
 *
 * @returns The collection.
 */
const buildPostCollection = (): ClientCollection =>
  prepareRegistry(buildTestConfig()).collections
    .post as unknown as ClientCollection

describe("buildDocumentFieldSections", () => {
  it("lays the fields and areas out in their sections, by column", () => {
    const post = buildPostCollection()
    const { main, side } = buildDocumentFieldSections(
      post,
      post.fields,
      post.areas
    )

    expect(main.map(({ key }) => key)).toEqual(["post", "content"])
    expect(side.map(({ key }) => key)).toEqual(["media", "details"])
    expect(main[1].layout).toEqual([])
    expect(main[1].areas.map(({ name }) => name)).toEqual(["sections"])
    expect(side[0].layout).toEqual(["cover", "gallery"])
  })

  it("leaves out a section of nothing the form shows, such as the areas of a create form", () => {
    const post = buildPostCollection()
    const { main } = buildDocumentFieldSections(post, post.fields)

    expect(main.map(({ key }) => key)).toEqual(["post"])
  })
})
