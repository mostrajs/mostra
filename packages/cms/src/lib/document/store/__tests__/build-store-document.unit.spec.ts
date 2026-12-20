import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { buildReadDocument } from "../../read-document/build-read-document"
import { buildReadPlacement } from "../../read-document/build-read-placement"
import { buildRelationPlacements } from "../../read-document/build-relation-placements"
import { buildStoreDocument } from "../build-store-document"
import { buildStoreSelection } from "../build-store-selection"
import type { MediaRead } from "../../types/media-read"
import { buildMediaFile } from "../../../__tests__/utils/build-media-file"
import { buildRichText } from "../../../__tests__/utils/build-rich-text"

const registry = prepareRegistry(buildTestConfig())
const collection = registry.collections.recipe

/**
 * Builds what the store answers of a recipe from the fields Medusa resolved.
 *
 * @param fields - The resolved fields.
 * @returns The selection.
 */
const buildSelection = (fields: string[]) =>
  buildStoreSelection(registry, collection, fields)

/** Every public column of a recipe and its whole area, as a single document's defaults resolve. */
const WHOLE = buildSelection(
  collection.storeQuery.retrieve.config.defaults!.map(String)
)

const media: MediaRead = {
  placement: buildReadPlacement(registry, registry.collections.recipe),
  records: {
    id: ["cover.jpg", "a.png", "b.png", "callout.jpg"].map(buildMediaFile),
    url: [],
  },
}

/** System columns a row read through Query holds. */
const SYSTEM = {
  created_at: "2026-11-18T09:00:00.000Z",
  updated_at: "2026-11-18T10:00:00.000Z",
  deleted_at: null,
}

/** A published recipe as `get-cms-document` reads it, with a step holding a tip and a callout. */
const recipe = {
  id: "trec_1",
  title: "Soup",
  slug: "soup",
  mostra_status: "published",
  mostra_published_at: "2026-11-18T10:00:00.000Z",
  mostra_created_by: "user_1",
  mostra_updated_by: "user_2",
  notes: "Season to taste",
  cover: "cover.jpg",
  gallery: ["b.png", "gone.png", "a.png"],
  summary: JSON.stringify(buildRichText("Warm")),
  metadata: null,
  ...SYSTEM,
  mostra_areas: [
    { id: "tsec_1", mostra_name: "sections", mostra_parent_id: null },
  ],
  sections: [
    {
      id: "tstep_1",
      mostra_block_type: "step",
      heading: "Cut",
      mostra_rank: 0,
      mostra_area_id: "tsec_1",
      ...SYSTEM,
      tips: [
        {
          id: "ttip_1",
          mostra_block_type: "tip",
          text: "Sharp",
          mostra_rank: 0,
          mostra_area_id: "tsec_2",
          ...SYSTEM,
        },
      ],
    },
    {
      id: "tcall_1",
      mostra_block_type: "callout",
      body: JSON.stringify(buildRichText("Hot")),
      image: "callout.jpg",
      mostra_rank: 1,
      mostra_area_id: "tsec_1",
      ...SYSTEM,
    },
  ],
}

describe("buildStoreDocument", () => {
  it("answers the public columns and status and every block in order, at any depth, without the authorship or a block's place", () => {
    expect(buildStoreDocument(buildReadDocument(recipe, media), WHOLE)).toEqual(
      {
        id: "trec_1",
        title: "Soup",
        slug: "soup",
        mostra_status: "published",
        mostra_published_at: "2026-11-18T10:00:00.000Z",
        updated_at: "2026-11-18T10:00:00.000Z",
        cover: buildMediaFile("cover.jpg"),
        gallery: [buildMediaFile("b.png"), buildMediaFile("a.png")],
        summary: buildRichText("Warm"),
        metadata: null,
        sections: [
          {
            id: "tstep_1",
            mostra_block_type: "step",
            heading: "Cut",
            tips: [{ id: "ttip_1", mostra_block_type: "tip", text: "Sharp" }],
          },
          {
            id: "tcall_1",
            mostra_block_type: "callout",
            body: buildRichText("Hot"),
            image: buildMediaFile("callout.jpg"),
          },
        ],
      }
    )
  })

  it("answers only the columns selected, id always", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(recipe, media),
        buildSelection(["title"])
      )
    ).toEqual({
      id: "trec_1",
      title: "Soup",
    })
  })

  it("answers only the block types and fields selected, through areas", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(recipe, media),
        buildSelection(["sections.step.heading", "sections.step.tips.tip.text"])
      ).sections
    ).toEqual([
      {
        id: "tstep_1",
        mostra_block_type: "step",
        heading: "Cut",
        tips: [{ id: "ttip_1", mostra_block_type: "tip", text: "Sharp" }],
      },
    ])
    expect(
      buildStoreDocument(
        buildReadDocument(recipe, media),
        buildSelection(["sections.callout.image"])
      ).sections
    ).toEqual([
      {
        id: "tcall_1",
        mostra_block_type: "callout",
        image: buildMediaFile("callout.jpg"),
      },
    ])
  })

  it("never answers a hidden field, even when the fields name it", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(recipe, media),
        buildSelection(["title", "notes"])
      )
    ).toEqual({ id: "trec_1", title: "Soup" })
  })

  it("hands on a path that is no column or area, such as a project's own link", () => {
    expect(
      buildStoreDocument(
        buildReadDocument(
          { ...recipe, campaign: { id: "camp_1", title: "Spring" } },
          media
        ),
        buildSelection(["campaign.title"])
      )
    ).toEqual({ id: "trec_1", campaign: { id: "camp_1", title: "Spring" } })
  })

  it("answers each relation selected with the columns selected of its documents, their media and rich text read", () => {
    const withRelations: MediaRead = {
      ...media,
      relations: buildRelationPlacements(registry, collection),
    }
    const stock = {
      id: "trec_2",
      title: "Stock",
      mostra_status: "published",
      mostra_published_at: "2026-11-17T10:00:00.000Z",
      notes: "Skim",
      cover: "cover.jpg",
      summary: JSON.stringify(buildRichText("Clear")),
      metadata: {},
      ...SYSTEM,
    }
    const soup = {
      id: "ttag_1",
      name: "Soup",
      mostra_status: "published",
      mostra_published_at: "2026-11-16T10:00:00.000Z",
      ...SYSTEM,
    }
    const document = buildStoreDocument(
      buildReadDocument(
        { ...recipe, related_recipe: stock, tags: [soup] },
        withRelations
      ),
      buildSelection(["related_recipe.*", "tags.name"])
    )

    expect(document.related_recipe).toEqual({
      id: "trec_2",
      title: "Stock",
      mostra_status: "published",
      mostra_published_at: "2026-11-17T10:00:00.000Z",
      updated_at: "2026-11-18T10:00:00.000Z",
      cover: buildMediaFile("cover.jpg"),
      summary: buildRichText("Clear"),
      metadata: null,
    })
    expect(document.tags).toEqual([
      {
        id: "ttag_1",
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
        buildReadDocument({ ...recipe, related_recipe: null }, media),
        buildSelection(["related_recipe.title"])
      )
    ).toEqual({ id: "trec_1", related_recipe: null })
  })

  it.each([
    ["an empty object", {}],
    ["undefined", undefined],
  ])("answers metadata as null when it is %s", (_label, metadata) => {
    expect(
      buildStoreDocument(
        buildReadDocument({ ...recipe, metadata }, media),
        WHOLE
      ).metadata
    ).toBe(null)
  })

  it("answers filled metadata whole", () => {
    const metadata = { theme: "dark", order: { top: 1 } }

    expect(
      buildStoreDocument(
        buildReadDocument({ ...recipe, metadata }, media),
        WHOLE
      ).metadata
    ).toEqual(metadata)
  })

  it("adds no metadata to a model without the column", () => {
    const { metadata: _metadata, ...withoutMetadata } = recipe

    expect(
      buildStoreDocument(buildReadDocument(withoutMetadata, media), WHOLE)
    ).not.toHaveProperty("metadata")
  })

  it("leaves out a block its area no longer allows, with its areas", () => {
    const document = buildStoreDocument(
      buildReadDocument(
        {
          ...recipe,
          sections: [
            { ...recipe.sections[0], mostra_allowed: false },
            recipe.sections[1],
          ],
        },
        media
      ),
      WHOLE
    )

    expect(document.sections).toEqual([
      expect.objectContaining({ id: "tcall_1" }),
    ])
  })

  it("leaves the document it is given untouched", () => {
    buildStoreDocument(buildReadDocument(recipe, media), WHOLE)

    expect(recipe).toMatchObject({
      mostra_status: "published",
      cover: "cover.jpg",
    })
    expect(recipe.sections[0]).toMatchObject({
      mostra_rank: 0,
      mostra_area_id: "tsec_1",
    })
  })
})
