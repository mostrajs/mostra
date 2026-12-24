import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadPlacement } from "../../read-document/build-read-placement"
import { findMissingMedia } from "../find-missing-media"
import type { DocumentRead } from "../../types/document-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"

const registry = prepareRegistry(buildTestConfig())

const read: DocumentRead = {
  placement: buildReadPlacement(registry, registry.collections.post),
  records: {
    id: ["cover.jpg", "a.pdf", "b.png"].map(buildMediaFile),
    url: [],
  },
}

describe("findMissingMedia", () => {
  it("names each field holding a value without a record, at its path", () => {
    expect(
      findMissingMedia(
        {
          cover: "cover.jpg",
          gallery: ["b.png", "a.pdf", "gone.png"],
          sections: [{ mostra_block_type: "image_text", image: "lost.jpg" }],
        },
        read
      )
    ).toEqual([
      { path: "gallery", message: 'The file "gone.png" was not found' },
      {
        path: "sections.0.image",
        message: 'The file "lost.jpg" was not found',
      },
    ])
  })

  it("finds nothing when every value has a record", () => {
    expect(
      findMissingMedia({ cover: "cover.jpg", gallery: ["a.pdf"] }, read)
    ).toEqual([])
  })
})
