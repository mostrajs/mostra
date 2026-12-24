import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadDocument } from "../../read-document/build-read-document"
import { buildReadPlacement } from "../../read-document/build-read-placement"
import { buildRelationPlacements } from "../../read-document/build-relation-placements"
import { buildStoreDocument } from "../build-store-document"
import { buildStoreSelection } from "../build-store-selection"
import type { DocumentRead } from "../../types/document-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"
import { buildRichText } from "../../../__tests__/utils/build-rich-text"

const registry = prepareRegistry(buildTestConfig())
const collection = registry.collections.post

/**
 * Builds what the store answers of a post from the fields Medusa resolved.
 *
 * @param fields - The resolved fields.
 * @returns The selection.
 */
const buildSelection = (fields: string[]) =>
  buildStoreSelection(registry, collection, fields)

/** Every public column of a post and its whole area, as a single document's defaults resolve. */
const WHOLE = buildSelection(
  collection.storeQuery.retrieve.config.defaults!.map(String)
)

const media: DocumentRead = {
  placement: buildReadPlacement(registry, registry.collections.post),
  records: {
    id: ["cover.jpg", "a.png", "b.png", "image-text.jpg"].map(buildMediaFile),
    url: [],
  },
}

/** System columns a row read through Query holds. */
const SYSTEM = {
  created_at: "2026-11-18T09:00:00.000Z",
  updated_at: "2026-11-18T10:00:00.000Z",
  deleted_at: null,
}

/** A published post as `get-cms-document` reads it, with a card grid holding a card and an image with text. */
const post = {
  id: "tpost_1",
  title: "Soup",
  slug: "soup",
  mostra_status: "published",
  mostra_published_at: "2026-11-18T10:00:00.000Z",
  mostra_created_by: "user_1",
  mostra_updated_by: "user_2",
  notes: "Season to taste",
  cover: "cover.jpg",
  gallery: ["b.png", "gone.png", "a.png"],
  body: JSON.stringify(buildRichText("Warm")),
  metadata: null,
  ...SYSTEM,
  mostra_areas: [
    { id: "tarea_1", mostra_name: "sections", mostra_parent_id: null },
  ],
  sections: [
    {
      id: "tcgrid_1",
      mostra_block_type: "card_grid",
      title: "Cut",
      mostra_rank: 0,
      mostra_area_id: "tarea_1",
      ...SYSTEM,
      items: [
        {
          id: "tcard_1",
          mostra_block_type: "card",
          title: "Sharp",
          mostra_rank: 0,
          mostra_area_id: "tarea_2",
          ...SYSTEM,
        },
      ],
    },
    {
      id: "timgtx_1",
      mostra_block_type: "image_text",
      body: JSON.stringify(buildRichText("Hot")),
      image: "image-text.jpg",
      mostra_rank: 1,
      mostra_area_id: "tarea_1",
      ...SYSTEM,
    },
  ],
}

describe("buildStoreDocument", () => {
  it("answers the public columns and status and every block in order, at any depth, without the authorship or a block's place", () => {
    expect(buildStoreDocument(buildReadDocument(post, media), WHOLE)).toEqual({
      id: "tpost_1",
      title: "Soup",
      slug: "soup",
      mostra_status: "published",
      mostra_published_at: "2026-11-18T10:00:00.000Z",
      updated_at: "2026-11-18T10:00:00.000Z",
      cover: buildMediaFile("cover.jpg"),
      gallery: [buildMediaFile("b.png"), buildMediaFile("a.png")],
      body: buildRichText("Warm"),
      metadata: null,
      sections: [
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          title: "Cut",
          items: [{ id: "tcard_1", mostra_block_type: "card", title: "Sharp" }],
        },
        {
          id: "timgtx_1",
          mostra_block_type: "image_text",
          body: buildRichText("Hot"),
          image: buildMediaFile("image-text.jpg"),
        },
      ],
    })
  })

  it("answers only the columns selected, id always", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(post, media),
        buildSelection(["title"])
      )
    ).toEqual({
      id: "tpost_1",
      title: "Soup",
    })
  })

  it("answers only the block types and fields selected, through areas", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(post, media),
        buildSelection([
          "sections.card_grid.title",
          "sections.card_grid.items.card.title",
        ])
      ).sections
    ).toEqual([
      {
        id: "tcgrid_1",
        mostra_block_type: "card_grid",
        title: "Cut",
        items: [{ id: "tcard_1", mostra_block_type: "card", title: "Sharp" }],
      },
    ])
    expect(
      buildStoreDocument(
        buildReadDocument(post, media),
        buildSelection(["sections.image_text.image"])
      ).sections
    ).toEqual([
      {
        id: "timgtx_1",
        mostra_block_type: "image_text",
        image: buildMediaFile("image-text.jpg"),
      },
    ])
  })

  it("never answers a hidden field, even when the fields name it", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(post, media),
        buildSelection(["title", "notes"])
      )
    ).toEqual({ id: "tpost_1", title: "Soup" })
  })

  it("hands on a path that is no column or area, such as a project's own link", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(
          { ...post, campaign: { id: "camp_1", title: "Spring" } },
          media
        ),
        buildSelection(["campaign.title"])
      )
    ).toEqual({ id: "tpost_1", campaign: { id: "camp_1", title: "Spring" } })
  })

  it("answers each relation selected with the columns selected of its documents, their media and rich text read", () => {
    const withRelations: DocumentRead = {
      ...media,
      relationPlacements: buildRelationPlacements(registry, collection),
    }
    const stock = {
      id: "tpost_2",
      title: "Stock",
      mostra_status: "published",
      mostra_published_at: "2026-11-17T10:00:00.000Z",
      notes: "Skim",
      cover: "cover.jpg",
      body: JSON.stringify(buildRichText("Clear")),
      metadata: {},
      ...SYSTEM,
    }
    const soup = {
      id: "tptag_1",
      name: "Soup",
      mostra_status: "published",
      mostra_published_at: "2026-11-16T10:00:00.000Z",
      ...SYSTEM,
    }
    const document = buildStoreDocument(
      buildReadDocument(
        { ...post, related_post: stock, tags: [soup] },
        withRelations
      ),
      buildSelection(["related_post.*", "tags.name"])
    )

    expect(document.related_post).toEqual({
      id: "tpost_2",
      title: "Stock",
      mostra_status: "published",
      mostra_published_at: "2026-11-17T10:00:00.000Z",
      updated_at: "2026-11-18T10:00:00.000Z",
      cover: buildMediaFile("cover.jpg"),
      body: buildRichText("Clear"),
      metadata: null,
    })
    expect(document.tags).toEqual([
      {
        id: "tptag_1",
        name: "Soup",
        mostra_status: "published",
        mostra_published_at: "2026-11-16T10:00:00.000Z",
        updated_at: "2026-11-18T10:00:00.000Z",
      },
    ])
  })

  it("answers null for a belongsTo without its document", () => {
    expect(
      buildStoreDocument(
        buildReadDocument({ ...post, related_post: null }, media),
        buildSelection(["related_post.title"])
      )
    ).toEqual({ id: "tpost_1", related_post: null })
  })

  it.each([
    ["an empty object", {}],
    ["undefined", undefined],
  ])("answers metadata as null when it is %s", (_label, metadata) => {
    expect(
      buildStoreDocument(buildReadDocument({ ...post, metadata }, media), WHOLE)
        .metadata
    ).toBe(null)
  })

  it("answers filled metadata whole", () => {
    const metadata = { theme: "dark", order: { top: 1 } }

    expect(
      buildStoreDocument(buildReadDocument({ ...post, metadata }, media), WHOLE)
        .metadata
    ).toEqual(metadata)
  })

  it("adds no metadata to a model without the column", () => {
    const { metadata: _metadata, ...withoutMetadata } = post

    expect(
      buildStoreDocument(buildReadDocument(withoutMetadata, media), WHOLE)
    ).not.toHaveProperty("metadata")
  })

  it("leaves out a block its area no longer allows, with its areas", () => {
    const document = buildStoreDocument(
      buildReadDocument(
        {
          ...post,
          sections: [
            { ...post.sections[0], mostra_allowed: false },
            post.sections[1],
          ],
        },
        media
      ),
      WHOLE
    )

    expect(document.sections).toEqual([
      expect.objectContaining({ id: "timgtx_1" }),
    ])
  })

  it("leaves the document it is given untouched", () => {
    buildStoreDocument(buildReadDocument(post, media), WHOLE)

    expect(post).toMatchObject({
      mostra_status: "published",
      cover: "cover.jpg",
    })
    expect(post.sections[0]).toMatchObject({
      mostra_rank: 0,
      mostra_area_id: "tarea_1",
    })
  })
})
