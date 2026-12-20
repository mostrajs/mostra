import { buildTestConfig } from "../../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../../../lib/registry/definition/prepare-registry"
import { listFormMedia } from "../list-form-media"
import { buildMediaFile } from "../../../../../../lib/__tests__/utils/build-media-file"

const registry = prepareRegistry(buildTestConfig())
const collection = {
  ...registry.collections.recipe,
  blocks: Object.values(registry.blocks),
} as unknown as ClientCollection

describe("listFormMedia", () => {
  it("lists the records the read holds in the document's and its blocks' media fields", () => {
    expect(
      listFormMedia(collection, {
        title: "Soup",
        cover: buildMediaFile("cover.png"),
        gallery: [buildMediaFile("a.png"), null],
        sections: [
          { mostra_block_type: "step", heading: "Cut" },
          {
            mostra_block_type: "callout",
            image: buildMediaFile("callout.png"),
          },
        ],
      })
    ).toEqual([
      buildMediaFile("cover.png"),
      buildMediaFile("a.png"),
      buildMediaFile("callout.png"),
    ])
  })

  it("lists nothing for stored values that are not records", () => {
    expect(
      listFormMedia(collection, { cover: "cover.png", sections: [] })
    ).toEqual([])
  })
})
