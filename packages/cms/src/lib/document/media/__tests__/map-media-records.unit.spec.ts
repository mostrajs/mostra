import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadPlacement } from "../../read-document/build-read-placement"
import { mapMediaRecords } from "../map-media-records"
import type { DocumentRead } from "../../types/document-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"

const registry = prepareRegistry(buildTestConfig())

/** A post with a cover, a gallery, and an image with text among its sections. */
const post = {
  title: "Soup",
  cover: "cover.jpg",
  gallery: ["b.png", "a.pdf", "gone.png"],
  sections: [
    { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Cut" },
    {
      id: "timgtx_1",
      mostra_block_type: "image_text",
      image: "image-text.jpg",
    },
  ],
}

const read: DocumentRead = {
  placement: buildReadPlacement(registry, registry.collections.post),
  records: {
    id: ["cover.jpg", "a.pdf", "b.png", "image-text.jpg"].map(buildMediaFile),
    url: [],
  },
}

describe("mapMediaRecords", () => {
  it("puts each record in place of its value, a list in its stored order without the missing", () => {
    const placed = mapMediaRecords(post, read)

    expect(placed.cover).toEqual(buildMediaFile("cover.jpg"))
    expect(placed.gallery).toEqual([
      buildMediaFile("b.png"),
      buildMediaFile("a.pdf"),
    ])
    expect((placed.sections as Record<string, unknown>[])[1].image).toEqual(
      buildMediaFile("image-text.jpg")
    )
  })

  it("answers null for one file not found, and keeps an empty field as it is", () => {
    const placed = mapMediaRecords({ cover: "gone.jpg", gallery: null }, read)

    expect(placed.cover).toBeNull()
    expect(placed.gallery).toBeNull()
  })

  it("leaves the document it is given untouched", () => {
    mapMediaRecords(post, read)

    expect(post.cover).toBe("cover.jpg")
    expect(post.sections[1]).toMatchObject({ image: "image-text.jpg" })
  })
})
