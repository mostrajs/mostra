import type { RegistryField } from "../../../field/admin-shared/types/field"
import { parseDocumentRichText } from "../parse-document-rich-text"
import type { ReadPlacement } from "../../types/read-placement"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/** A rich text document of one paragraph. */
const DOCUMENT = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Warm" }] },
    ],
  },
}

/**
 * Builds a `richtext` field.
 *
 * @param name - The field's name.
 * @returns The field.
 */
const buildRichTextField = (name: string) =>
  ({ name, kind: FieldType.RICHTEXT }) as RegistryField

const PLACEMENT: ReadPlacement = {
  areas: [{ name: "sections", label: "Sections", blocks: ["hero"] }],
  blocks: [
    {
      slug: "hero",
      areas: [],
      mediaFields: [],
      richTextFields: [buildRichTextField("body")],
    },
  ],
  mediaFields: [],
  richTextFields: [buildRichTextField("summary")],
}

describe("parseDocumentRichText", () => {
  it("parses the document's and each block's rich text, and keeps the other keys", () => {
    const stored = JSON.stringify(DOCUMENT)

    expect(
      parseDocumentRichText(
        {
          id: "page_1",
          summary: stored,
          sections: [{ id: "hero_1", mostra_block_type: "hero", body: stored }],
        },
        PLACEMENT
      )
    ).toEqual({
      id: "page_1",
      summary: DOCUMENT,
      sections: [{ id: "hero_1", mostra_block_type: "hero", body: DOCUMENT }],
    })
  })

  it("leaves a document without rich text fields as it is", () => {
    const document = { id: "page_1", title: "Home" }

    expect(
      parseDocumentRichText(document, { ...PLACEMENT, richTextFields: [] })
    ).toEqual(document)
  })
})
