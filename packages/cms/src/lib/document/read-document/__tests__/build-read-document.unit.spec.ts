import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadDocument } from "../build-read-document"
import { buildReadPlacement } from "../build-read-placement"
import { buildRelationPlacements } from "../build-relation-placements"
import type { MediaRead } from "../../types/media-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"
import { buildRichText } from "../../../__tests__/utils/build-rich-text"

const registry = prepareRegistry(buildTestConfig())

const media: MediaRead = {
  placement: buildReadPlacement(registry, registry.collections.recipe),
  records: {
    id: ["cover.jpg", "a.png", "callout.jpg"].map(buildMediaFile),
    url: [],
  },
}

/** A recipe as a read finds it, with a callout holding an image and rich text. */
const recipe = {
  id: "trec_1",
  title: "Soup",
  cover: "cover.jpg",
  gallery: ["gone.png", "a.png"],
  summary: JSON.stringify(buildRichText("Warm")),
  sections: [
    {
      id: "tcall_1",
      mostra_block_type: "callout",
      body: JSON.stringify(buildRichText("Hot")),
      image: "callout.jpg",
    },
  ],
}

describe("buildReadDocument", () => {
  it("places the media records and the rich text documents of a document and of its blocks", () => {
    expect(buildReadDocument(recipe, media)).toEqual({
      id: "trec_1",
      title: "Soup",
      cover: buildMediaFile("cover.jpg"),
      gallery: [buildMediaFile("a.png")],
      summary: buildRichText("Warm"),
      sections: [
        {
          id: "tcall_1",
          mostra_block_type: "callout",
          body: buildRichText("Hot"),
          image: buildMediaFile("callout.jpg"),
        },
      ],
    })
  })

  it("answers null for one file not found", () => {
    expect(
      buildReadDocument({ ...recipe, cover: "gone.jpg" }, media).cover
    ).toBeNull()
  })

  it("places the media records and the rich text documents of each related document", () => {
    const withRelations: MediaRead = {
      ...media,
      relations: buildRelationPlacements(registry, registry.collections.recipe),
    }
    const related = {
      id: "trec_2",
      cover: "cover.jpg",
      summary: JSON.stringify(buildRichText("Cold")),
    }

    expect(
      buildReadDocument(
        { id: "trec_1", related_recipe: related, related_by: [related] },
        withRelations
      )
    ).toEqual({
      id: "trec_1",
      related_recipe: {
        id: "trec_2",
        cover: buildMediaFile("cover.jpg"),
        summary: buildRichText("Cold"),
      },
      related_by: [
        {
          id: "trec_2",
          cover: buildMediaFile("cover.jpg"),
          summary: buildRichText("Cold"),
        },
      ],
    })
    expect(
      buildReadDocument({ id: "trec_1", related_recipe: null }, withRelations)
    ).toEqual({ id: "trec_1", related_recipe: null })
  })

  it("leaves the document it is given untouched", () => {
    buildReadDocument(recipe, media)

    expect(recipe).toMatchObject({
      cover: "cover.jpg",
      summary: JSON.stringify(buildRichText("Warm")),
    })
    expect(recipe.sections[0]).toMatchObject({ image: "callout.jpg" })
  })
})
