import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { buildReadPlacement } from "../../../../lib/document/read-document/build-read-placement"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { buildAdminDocumentRead } from "../build-admin-document-read"
import { buildAdminReadWithMedia } from "../build-admin-read-with-media"
import type { DocumentRow } from "../../types/document"
import type { CmsVersionRecord } from "../../types/version-record"
import { DocumentStatus } from "../../../../lib/collection"
import { DocumentUpdateAction } from "../../../../lib/document"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"

/**
 * Builds a post's row.
 *
 * @param status - Its status.
 * @returns The row.
 */
const buildRow = (status: DocumentRow["mostra_status"]): DocumentRow => ({
  id: "tpost_1",
  mostra_status: status,
  updated_at: "2026-11-09T10:00:00.000Z",
  title: "Soup",
})

/**
 * Builds a latest version.
 *
 * @param status - Its status.
 * @returns The version, with a snapshot holding another title.
 */
const buildVersion = (status: CmsVersionRecord["status"]) =>
  ({
    id: "cmsver_4",
    version: 4,
    status,
    snapshot: { title: "Bean stew" },
  }) as unknown as CmsVersionRecord

describe("buildAdminReadWithMedia", () => {
  const registry = prepareRegistry(buildTestConfig())
  const media = {
    placement: buildReadPlacement(registry, registry.collections.post),
    records: {
      id: ["old.jpg", "new.jpg"].map((id) => ({
        id,
        url: `http://localhost/static/${id}`,
      })),
      url: [],
    },
  }
  const read = buildAdminDocumentRead(
    { ...buildRow(DocumentStatus.PUBLISHED), cover: "old.jpg" },
    {
      id: "cmsver_1",
      collection: "post",
      document_id: "tpost_1",
      locale: null,
      version: 2,
      status: DocumentStatus.DRAFT,
      latest: true,
      change_type: DocumentUpdateAction.SAVE,
      restored_from: null,
      changed_fields: ["cover"],
      draft_fields: [],
      created_by: "user_1",
      created_at: "2026-11-09T10:00:00.000Z",
      snapshot: { title: "Soup", cover: "new.jpg" },
    } as CmsVersionRecord
  )

  it("leaves out each block's rank and area id at any depth", () => {
    const completed = buildAdminReadWithMedia(
      buildAdminDocumentRead({
        ...buildRow(DocumentStatus.DRAFT),
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            mostra_rank: 0,
            mostra_area_id: "tarea_1",
            items: [
              {
                id: "tcard_1",
                mostra_block_type: "card",
                title: "Sharp knife",
                mostra_rank: 0,
                mostra_area_id: "tarea_2",
              },
            ],
          },
        ],
      }),
      media
    )

    expect(completed.document.sections).toEqual([
      {
        id: "tcgrid_1",
        mostra_block_type: "card_grid",
        items: [
          { id: "tcard_1", mostra_block_type: "card", title: "Sharp knife" },
        ],
      },
    ])
  })

  it("puts the records in place of the values in the row and in the snapshot", () => {
    const placed = buildAdminReadWithMedia(read, media)

    expect(placed.document.cover).toEqual({
      id: "old.jpg",
      url: "http://localhost/static/old.jpg",
    })
    expect(placed.latest_version!.snapshot!.cover).toEqual({
      id: "new.jpg",
      url: "http://localhost/static/new.jpg",
    })
    expect(placed.latest_version!.version).toBe(2)
  })
})

describe("buildAdminReadWithMedia, on rich text", () => {
  const config = buildTestConfig()
  config.collections[0].fields!.cover = {
    type: FieldType.RICHTEXT,
    label: "Body",
  }
  config.blocks!.find(({ slug }) => slug === "image_text")!.fields!.body = {
    type: FieldType.RICHTEXT,
    label: "Body",
  }
  const registry = prepareRegistry(config)
  const media = {
    placement: buildReadPlacement(registry, registry.collections.post),
    records: { id: [], url: [] },
  }
  const document = {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [{ type: "text", text: "Hot" }] },
      ],
    },
  }

  /**
   * Reads the text of each paragraph of a parsed document.
   *
   * @param value - The parsed value.
   * @returns Per paragraph, the texts of its nodes.
   */
  const readParagraphs = (value: unknown) =>
    (
      value as { root: { children: { children: { text: string }[] }[] } }
    ).root.children.map(({ children }) => children.map(({ text }) => text))

  it("parses the row's rich text at any depth, and reads plain text as paragraphs", () => {
    const completed = buildAdminReadWithMedia(
      buildAdminDocumentRead({
        ...buildRow(DocumentStatus.DRAFT),
        cover: JSON.stringify(document),
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            mostra_rank: 0,
            mostra_area_id: "tarea_1",
            items: [],
          },
          {
            id: "timgtx_1",
            mostra_block_type: "image_text",
            body: "Hot\nPan",
            mostra_rank: 1,
            mostra_area_id: "tarea_1",
          },
        ],
      }),
      media
    )

    expect(completed.document.cover).toEqual(document)
    expect(
      readParagraphs(
        (completed.document.sections as Record<string, unknown>[])[1].body
      )
    ).toEqual([["Hot"], ["Pan"]])
  })

  it("keeps a snapshot's document, and reads an empty value as null", () => {
    const completed = buildAdminReadWithMedia(
      buildAdminDocumentRead(
        { ...buildRow(DocumentStatus.DRAFT), cover: null },
        {
          ...buildVersion(DocumentStatus.DRAFT),
          snapshot: { title: "Soup", cover: document },
        } as CmsVersionRecord
      ),
      media
    )

    expect(completed.document.cover).toBeNull()
    expect(completed.latest_version!.snapshot!.cover).toBe(document)
  })
})
