import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadDocument } from "../build-read-document"
import { buildReadPlacement } from "../build-read-placement"
import { buildRelationPlacements } from "../build-relation-placements"
import type { DocumentRead } from "../../types/document-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"
import { buildRichText } from "../../../__tests__/utils/build-rich-text"

const registry = prepareRegistry(buildTestConfig())

const media: DocumentRead = {
  placement: buildReadPlacement(registry, registry.collections.post),
  records: {
    id: ["cover.jpg", "a.png", "image-text.jpg"].map(buildMediaFile),
    url: [],
  },
}

/** A post as a read finds it, with an image with text holding an image and rich text. */
const post = {
  id: "tpost_1",
  title: "Soup",
  cover: "cover.jpg",
  gallery: ["gone.png", "a.png"],
  body: JSON.stringify(buildRichText("Warm")),
  sections: [
    {
      id: "timgtx_1",
      mostra_block_type: "image_text",
      body: JSON.stringify(buildRichText("Hot")),
      image: "image-text.jpg",
    },
  ],
}

describe("buildReadDocument", () => {
  it("places the media records and the rich text documents of a document and of its blocks", () => {
    expect(buildReadDocument(post, media)).toEqual({
      id: "tpost_1",
      title: "Soup",
      cover: buildMediaFile("cover.jpg"),
      gallery: [buildMediaFile("a.png")],
      body: buildRichText("Warm"),
      sections: [
        {
          id: "timgtx_1",
          mostra_block_type: "image_text",
          body: buildRichText("Hot"),
          image: buildMediaFile("image-text.jpg"),
        },
      ],
    })
  })

  it("answers null for one file not found", () => {
    expect(
      buildReadDocument({ ...post, cover: "gone.jpg" }, media).cover
    ).toBeNull()
  })

  it("places the media records and the rich text documents of each related document", () => {
    const withRelations: DocumentRead = {
      ...media,
      relationPlacements: buildRelationPlacements(
        registry,
        registry.collections.post
      ),
    }
    const related = {
      id: "tpost_2",
      cover: "cover.jpg",
      body: JSON.stringify(buildRichText("Cold")),
    }

    expect(
      buildReadDocument(
        { id: "tpost_1", related_post: related, related_by: [related] },
        withRelations
      )
    ).toEqual({
      id: "tpost_1",
      related_post: {
        id: "tpost_2",
        cover: buildMediaFile("cover.jpg"),
        body: buildRichText("Cold"),
      },
      related_by: [
        {
          id: "tpost_2",
          cover: buildMediaFile("cover.jpg"),
          body: buildRichText("Cold"),
        },
      ],
    })
    expect(
      buildReadDocument({ id: "tpost_1", related_post: null }, withRelations)
    ).toEqual({ id: "tpost_1", related_post: null })
  })

  it("leaves the document it is given untouched", () => {
    buildReadDocument(post, media)

    expect(post).toMatchObject({
      cover: "cover.jpg",
      body: JSON.stringify(buildRichText("Warm")),
    })
    expect(post.sections[0]).toMatchObject({ image: "image-text.jpg" })
  })
})
