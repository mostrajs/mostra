import {
  ADMIN_EXTENSIONS_STORE_KEY,
  defineRichTextEditor,
} from "../../../admin-extensions/registry"
import { FieldType } from "../../../lib/config/admin-shared/constants/field-type"
import type { RichTextFormat } from "../../../lib/config/admin-shared/types/rich-text-editor"
import type { Field } from "../../../lib/field/admin-shared/types/field"
import type { AdminCollectionsResponse } from "../../hooks/api/collections/collections"
import { prepareRichTextFields } from "../prepare-rich-text-fields"

const format: RichTextFormat = {
  parse: () => null,
  isDocument: () => false,
  isEmpty: () => true,
  findError: () => undefined,
  formatPlainText: () => "",
}

/**
 * Builds a field with the keys every field has.
 *
 * @param overrides - The keys the test sets.
 * @returns The field.
 */
const buildField = (overrides: Partial<Field> = {}): Field => ({
  name: "title",
  kind: FieldType.TEXT,
  label: "Title",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

/**
 * Builds a collection list as far as the function reads it.
 *
 * @param fields - The fields of its one collection.
 * @param blockFields - The fields of the collection's one block type.
 * @returns The list.
 */
const buildList = (
  fields: Field[],
  blockFields: Field[] = []
): AdminCollectionsResponse<string> =>
  ({
    collections: [{ slug: "posts", fields, blocks: [{ fields: blockFields }] }],
    routes: [],
  }) as unknown as AdminCollectionsResponse<string>

const richTextField = buildField({
  name: "body",
  kind: FieldType.RICHTEXT,
  editor: "test-editor",
})

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[
    ADMIN_EXTENSIONS_STORE_KEY
  ]
})

describe("prepareRichTextFields", () => {
  it("gives the richtext fields of a collection and of its blocks their editor's format", () => {
    defineRichTextEditor("test-editor", {
      format,
      load: async () => ({ default: () => null }),
    })

    const [{ fields, blocks }] = prepareRichTextFields(
      buildList([buildField(), richTextField], [richTextField])
    ).collections

    expect(fields).toEqual([buildField(), { ...richTextField, format }])
    expect(blocks[0].fields).toEqual([{ ...richTextField, format }])
  })

  it("keeps a field without a format when the Admin does not have its editor", () => {
    const [{ fields }] = prepareRichTextFields(
      buildList([richTextField])
    ).collections

    expect(fields).toEqual([richTextField])
  })
})
