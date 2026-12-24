import type { ClientCollection } from "../../../../../../lib/collection/admin-shared/types/collection"
import { buildEditDefaults } from "../build-edit-defaults"
import { buildDocumentValue } from "../build-document-value"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"

/** A collection of two fields and one area, whose area takes a hero block. */
const collection = {
  fields: [{ name: "title" }, { name: "slug" }],
  areas: [{ name: "sections" }],
  blocks: [{ slug: "hero", fields: [{ name: "title" }, { name: "cta_href" }] }],
} as unknown as ClientCollection

describe("buildDocumentValue", () => {
  it("picks the document's fields and maps each area's rows to blocks", () => {
    expect(
      buildDocumentValue(collection, {
        title: "Summer offer",
        slug: "summer",
        sections: [
          {
            id: "blk_1",
            mostra_block_type: "hero",
            title: "Sale",
            cta_href: "/offer",
          },
        ],
      })
    ).toEqual({
      fields: { title: "Summer offer", slug: "summer" },
      areas: {
        sections: [
          {
            type: "hero",
            fields: { title: "Sale", cta_href: "/offer" },
            areas: {},
          },
        ],
      },
    })
  })

  it("leaves out the fields the form does not hold, as the create form shows some only", () => {
    expect(buildDocumentValue(collection, { title: "Draft" })).toEqual({
      fields: { title: "Draft" },
      areas: { sections: [] },
    })
  })

  it("gives a block of a type the collection does not know no fields", () => {
    expect(
      buildDocumentValue(collection, {
        sections: [{ mostra_block_type: "gone", title: "Old" }],
      }).areas.sections
    ).toEqual([{ type: "gone", fields: {}, areas: {} }])
  })

  describe("with the values of a stored document", () => {
    /** A collection whose form shows the title alone, its other fields and its area in other sections. */
    const whole = {
      fields: [
        { name: "title", kind: FieldType.TEXT },
        { name: "cover", kind: FieldType.MEDIA, stores: "id" },
        {
          name: "cooked_at",
          kind: FieldType.DATE,
          defaultValue: "2026-12-24T18:00:00Z",
        },
      ],
      areas: [{ name: "sections", blocks: ["hero"] }],
      blocks: [
        {
          slug: "hero",
          fields: [{ name: "title", kind: FieldType.TEXT }],
          areas: [],
        },
      ],
    } as unknown as ClientCollection
    const storedValues = buildEditDefaults(whole, {
      title: "Soup",
      cover: { id: "cover.png", url: "http://localhost/static/cover.png" },
      cooked_at: "2026-12-01T10:00:00.000Z",
      sections: [{ id: "blk_1", mostra_block_type: "hero", title: "Sale" }],
    }).document

    it("gives a media field, a date and an area of another section in the form's own shape", () => {
      const { fields, areas } = buildDocumentValue(
        whole,
        { title: "Soup" },
        storedValues
      )

      expect(fields.cover).toBe("cover.png")
      expect(fields.cooked_at).toEqual(new Date("2026-12-01T10:00:00.000Z"))
      expect(areas.sections).toEqual([
        { type: "hero", fields: { title: "Sale" }, areas: {} },
      ])
    })

    it("gives the form's value over the stored one, an emptied one included", () => {
      expect(
        buildDocumentValue(whole, { title: "Stew" }, storedValues).fields.title
      ).toBe("Stew")
      expect(
        buildDocumentValue(whole, { title: "" }, storedValues).fields.title
      ).toBe("")
    })

    it("gives another section's fields their defaults before the first save", () => {
      expect(
        buildDocumentValue(
          whole,
          { title: "Soup" },
          buildEditDefaults(whole, null).document
        )
      ).toEqual({
        fields: {
          title: "Soup",
          cover: "",
          cooked_at: new Date("2026-12-24T18:00:00Z"),
        },
        areas: { sections: [] },
      })
    })
  })
})
