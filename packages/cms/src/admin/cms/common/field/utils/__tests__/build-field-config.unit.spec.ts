import {
  ADMIN_EXTENSIONS_STORE_KEY,
  defineOptionsHook,
} from "../../../../../../admin-extensions/registry"
import type { Field } from "../../../../../../lib/field/admin-shared/types/field"
import type { ResolvedRichTextFeature } from "../../../../../../shared/rich-text/types/feature"
import { buildFieldConfig } from "../build-field-config"
import type { OptionsHook } from "../../../../../../admin-extensions/types/options-hook"
import { FieldRequired } from "../../../../../../shared/field/constants/field-required"
import { MediaReference } from "../../../../../../shared/media/constants/media-reference"
import { FieldType } from "../../../../../../lib/config/admin-shared/constants/field-type"
import { ManagerFormFieldType } from "../../../../../components/manager-form-fields/constants/manager-form-field-type"

afterEach(() => {
  delete (globalThis as unknown as Record<symbol, unknown>)[
    ADMIN_EXTENSIONS_STORE_KEY
  ]
})

/**
 * Builds a field with the keys every field has.
 *
 * @param overrides - The keys the test sets.
 * @returns The field.
 */
const buildField = (overrides: Partial<Field>): Field => ({
  name: "title",
  kind: FieldType.TEXT,
  label: "Title",
  searchable: false,
  translatable: false,
  nullable: true,
  multiline: false,
  ...overrides,
})

describe("buildFieldConfig", () => {
  it("describes a text field with its label and description", () => {
    expect(
      buildFieldConfig(
        buildField({
          description: "The line above the title",
          required: FieldRequired.ALWAYS,
        })
      )
    ).toEqual({
      type: ManagerFormFieldType.TEXT,
      name: "title",
      label: "Title",
      description: "The line above the title",
      required: "always",
      options: undefined,
    })
  })

  it("passes a text field's recommended length and placeholder source", () => {
    expect(
      buildFieldConfig(
        buildField({ recommendedLength: 60, placeholderFrom: "headline" })
      )
    ).toMatchObject({ recommendedLength: 60, placeholderFrom: "headline" })
  })

  it("passes when a field must be filled as its word, and none for an optional field", () => {
    expect(
      buildFieldConfig(buildField({ required: FieldRequired.ALWAYS })).required
    ).toBe("always")
    expect(
      buildFieldConfig(buildField({ required: FieldRequired.PUBLISH })).required
    ).toBe("publish")
    expect(buildFieldConfig(buildField({})).required).toBeUndefined()
  })

  it("renders a textarea input as a textarea and each kind as its type", () => {
    expect(buildFieldConfig(buildField({ multiline: true })).type).toBe(
      ManagerFormFieldType.TEXTAREA
    )
    expect(buildFieldConfig(buildField({ kind: FieldType.SLUG })).type).toBe(
      ManagerFormFieldType.TEXT
    )
    expect(buildFieldConfig(buildField({ kind: FieldType.NUMBER })).type).toBe(
      ManagerFormFieldType.NUMBER
    )
    expect(buildFieldConfig(buildField({ kind: FieldType.BOOLEAN })).type).toBe(
      ManagerFormFieldType.SWITCH
    )
    expect(
      buildFieldConfig(buildField({ kind: FieldType.TEXT_LIST })).type
    ).toBe(ManagerFormFieldType.CHIP_INPUT)
  })

  it("gives a select its options with their labels", () => {
    expect(
      buildFieldConfig(
        buildField({
          kind: FieldType.SELECT,
          options: [{ value: "left", label: "Left" }],
        })
      ).options
    ).toEqual([{ value: "left", label: "Left" }])
  })

  it("passes whether the editor can empty the field", () => {
    expect(
      buildFieldConfig(buildField({ kind: FieldType.SELECT, clearable: false }))
        .clearable
    ).toBe(false)
  })

  it("gives a combobox whose options a hook gives the hook registered under its name", () => {
    const useProducts: OptionsHook = () => ({
      options: [{ value: "prod_1", label: "Shirt" }],
      isPending: false,
      isError: false,
    })
    defineOptionsHook("products", useProducts)

    expect(
      buildFieldConfig(
        buildField({ kind: FieldType.COMBOBOX, options: { hook: "products" } })
      )
    ).toMatchObject({
      type: ManagerFormFieldType.COMBOBOX,
      options: undefined,
      optionsHookName: "products",
      optionsHook: useProducts,
    })
  })

  it("leaves a combobox without a hook when no one registered its name", () => {
    const config = buildFieldConfig(
      buildField({ kind: FieldType.COMBOBOX, options: { hook: "products" } })
    )

    expect(config).toMatchObject({
      type: ManagerFormFieldType.COMBOBOX,
      optionsHookName: "products",
    })
    expect(config.optionsHook).toBeUndefined()
  })

  it("gives a combobox with listed options those options and no source", () => {
    const config = buildFieldConfig(
      buildField({
        kind: FieldType.COMBOBOX,
        options: [{ value: "left", label: "Left" }],
      })
    )

    expect(config).toMatchObject({
      type: ManagerFormFieldType.COMBOBOX,
      options: [{ value: "left", label: "Left" }],
    })
    expect(config.optionsHookName).toBeUndefined()
    expect(config.optionsHook).toBeUndefined()
  })

  it("gives a combobox of several values its multiple and its max as maxItems", () => {
    expect(
      buildFieldConfig(
        buildField({
          kind: FieldType.COMBOBOX,
          options: { hook: "products" },
          multiple: true,
          max: 3,
        })
      )
    ).toMatchObject({
      type: ManagerFormFieldType.COMBOBOX,
      multiple: true,
      maxItems: 3,
    })
  })

  it("gives a combobox of one value neither multiple nor maxItems", () => {
    const config = buildFieldConfig(
      buildField({
        kind: FieldType.COMBOBOX,
        options: { hook: "products" },
        multiple: false,
      })
    )

    expect(config.multiple).toBeUndefined()
    expect(config.maxItems).toBeUndefined()
  })

  it("draws a manyToMany relationship with a hook as a combobox of several values", () => {
    expect(
      buildFieldConfig(
        buildField({
          name: "tag_ids",
          kind: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          options: { hook: "tags" },
          multiple: true,
        })
      )
    ).toMatchObject({
      type: ManagerFormFieldType.COMBOBOX,
      optionsHookName: "tags",
      multiple: true,
    })
  })

  it("draws a manyToMany relationship without a hook as a chip input of the ids", () => {
    expect(
      buildFieldConfig(
        buildField({
          name: "tag_ids",
          kind: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          multiple: true,
        })
      )
    ).toMatchObject({ type: ManagerFormFieldType.CHIP_INPUT, multiple: true })
  })

  it("draws a belongsTo relationship without a hook as a text input of the id", () => {
    const config = buildFieldConfig(
      buildField({
        name: "post_id",
        kind: FieldType.RELATIONSHIP,
        relationTo: "post",
        multiple: false,
      })
    )

    expect(config.type).toBe(ManagerFormFieldType.TEXT)
    expect(config.multiple).toBeUndefined()
  })

  it("describes a date field as a date", () => {
    expect(buildFieldConfig(buildField({ kind: FieldType.DATE })).type).toBe(
      ManagerFormFieldType.DATE
    )
  })

  it("gives a media field what it stores, its types and how many files it holds", () => {
    expect(
      buildFieldConfig(
        buildField({
          kind: FieldType.MEDIA,
          stores: MediaReference.ID,
          mimeTypes: ["image/png"],
          multiple: true,
          max: 3,
        })
      )
    ).toMatchObject({
      type: ManagerFormFieldType.MEDIA,
      media: {
        reference: MediaReference.ID,
        accept: ["image/png"],
        multiple: true,
        max: 3,
      },
    })
  })

  it("gives no media settings to another kind", () => {
    expect(buildFieldConfig(buildField({})).media).toBeUndefined()
  })

  it("gives a richtext field its features, each with its options", () => {
    const features: ResolvedRichTextFeature[] = [
      { key: "bold", props: {} },
      {
        key: "link",
        props: { linkPolicy: { protocols: ["https"], relative: false } },
      },
    ]

    expect(
      buildFieldConfig(buildField({ kind: FieldType.RICHTEXT, features }))
    ).toMatchObject({
      type: ManagerFormFieldType.RICHTEXT,
      richText: { features },
    })
  })

  it("gives no rich text settings to another kind", () => {
    expect(buildFieldConfig(buildField({})).richText).toBeUndefined()
  })
})
