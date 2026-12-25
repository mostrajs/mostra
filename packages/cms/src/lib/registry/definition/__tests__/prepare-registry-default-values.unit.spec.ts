import { model } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../__tests__/fixtures"
import type { Config } from "../../../config/types/config"
import type { FieldConfig } from "../../../config/admin-shared/types/field"
import { prepareRegistry } from "../prepare-registry"
import { FieldType } from "../../../config/admin-shared/constants/field-type"

/**
 * Builds the test config with a collection of one field, named `value`, on a column of its own.
 *
 * @param column - The column.
 * @param field - The field's config, which a test may break as a config in JavaScript can.
 * @returns The config.
 */
const buildConfig = (
  column: Parameters<typeof model.define>[1][string],
  field: Record<string, unknown>
): Config => {
  const config = buildTestConfig()
  const menuLink = config.collections.find(({ slug }) => slug === "menu_link")!

  config.collections.push({
    ...menuLink,
    slug: "sample",
    labels: { singular: "Sample", plural: "Samples" },
    model: model.define("test_sample", {
      id: model.id({ prefix: "tsample" }).primaryKey(),
      value: column,
      mostra_status: model.enum(["draft", "published"]).default("draft"),
      mostra_published_at: model.dateTime().nullable(),
      mostra_created_by: model.text().nullable(),
      mostra_updated_by: model.text().nullable(),
    }),
    admin: { sections: [{ key: "main", label: "Main", fields: ["value"] }] },
    fields: { value: { label: "Value", ...field } as FieldConfig },
  })

  return config
}

/**
 * Prepares the collection of `buildConfig`.
 *
 * @param column - The column.
 * @param field - The field's config.
 * @returns The prepared collection.
 */
const prepareSample = (...[column, field]: Parameters<typeof buildConfig>) =>
  prepareRegistry(buildConfig(column, field)).collections.sample

const options = [
  { value: "wide", label: "Wide" },
  { value: "narrow", label: "Narrow" },
]

describe("prepareRegistry, on default values", () => {
  it.each<[string, Parameters<typeof buildConfig>[0], Record<string, unknown>]>(
    [
      ["text", model.text(), { defaultValue: "Welcome" }],
      ["textarea", model.text(), { defaultValue: "Welcome\nto the shop" }],
      ["url", model.text(), { defaultValue: "/about" }],
      ["number", model.number(), { defaultValue: 0 }],
      ["boolean", model.boolean(), { defaultValue: false }],
      ["date", model.dateTime(), { defaultValue: "2026-01-31T10:00:00+01:00" }],
      ["text_list", model.array(), { defaultValue: ["Welcome"] }],
      ["select", model.text(), { options, defaultValue: "wide" }],
      ["combobox", model.text(), { options, defaultValue: "wide" }],
      [
        "combobox",
        model.array(),
        { options, multiple: true, max: 2, defaultValue: ["wide", "narrow"] },
      ],
      [
        "combobox",
        model.text(),
        { options: { hook: "covers" }, defaultValue: "any text" },
      ],
    ]
  )("keeps the default of a %s", (type, column, field) => {
    const { fields, requiredColumns } = prepareSample(column, {
      type,
      ...field,
    })

    expect(fields[0]).toMatchObject({
      nullable: false,
      defaultValue: field.defaultValue,
    })
    expect(requiredColumns).toEqual([])
  })

  it("tells the Admin that a column takes null, and gives no default the config does not", () => {
    const [field] = prepareSample(model.number().default(3).nullable(), {
      type: FieldType.NUMBER,
    }).fields

    expect(field.nullable).toBe(true)
    expect(field).not.toHaveProperty("defaultValue")
  })

  it("needs neither key for a switch on a column that is not nullable", () => {
    expect(
      prepareSample(model.boolean().default(true), { type: FieldType.BOOLEAN })
        .requiredColumns
    ).toEqual([])
  })

  it("lets a draft start with a default only its publish refuses", () => {
    expect(() =>
      prepareSample(model.text().nullable(), {
        type: "text",
        defaultValue: "Welcome",
        serverPublishValidation: z.string().min(10),
      })
    ).not.toThrow()
  })

  it("needs a listed column's value from the config, whatever the model's default is", () => {
    expect(() =>
      prepareSample(model.number().default(3), { type: FieldType.NUMBER })
    ).toThrow(
      'collection "sample": "value" is required by its column, so its field needs a "defaultValue", or a "serverValidation" that refuses an empty value'
    )
    expect(() =>
      prepareSample(model.text().default("key"), {
        type: FieldType.MEDIA,
        stores: "id",
      })
    ).toThrow(
      '"value" is required by its column, so its field\'s "serverValidation" must refuse an empty value'
    )
  })

  it.each<
    [string, Parameters<typeof buildConfig>[0], Record<string, unknown>, string]
  >([
    [
      "a type that takes none",
      model.text().nullable(),
      { type: FieldType.MEDIA, stores: "id", defaultValue: "file_1" },
      'field "value" of type "media" takes no "defaultValue"',
    ],
    [
      "a wrong type",
      model.number().nullable(),
      { type: FieldType.NUMBER, defaultValue: "three" },
      'field "value" has a "defaultValue" that does not fit it: Invalid input: expected number, received string',
    ],
    [
      "an option the config does not list",
      model.text().nullable(),
      { type: FieldType.SELECT, options, defaultValue: "huge" },
      'field "value" has a "defaultValue" that does not fit it: Invalid option',
    ],
    [
      "more values than max",
      model.array().nullable(),
      {
        type: FieldType.COMBOBOX,
        options,
        multiple: true,
        max: 1,
        defaultValue: ["wide", "narrow"],
      },
      "does not fit it: Choose at most 1 options",
    ],
    [
      "a link outside the linkPolicy",
      model.text().nullable(),
      { type: FieldType.URL, defaultValue: "ftp://example.com" },
      'field "value" has a "defaultValue" that does not fit it',
    ],
    [
      "a date without an offset",
      model.dateTime().nullable(),
      { type: FieldType.DATE, defaultValue: "2026-01-31" },
      "does not fit it: give an ISO date and time with an offset",
    ],
    [
      "a date that is no text",
      model.dateTime().nullable(),
      { type: FieldType.DATE, defaultValue: new Date(0) },
      "does not fit it: give an ISO date and time with an offset",
    ],
    ...["", null].map(
      (defaultValue): [string, any, Record<string, unknown>, string] => [
        `an empty value, ${JSON.stringify(defaultValue)}`,
        model.text().nullable(),
        { type: "text", defaultValue },
        'field "value" has an empty "defaultValue"',
      ]
    ),
    [
      "an empty list",
      model.array().nullable(),
      { type: FieldType.TEXT_LIST, defaultValue: [] },
      'field "value" has an empty "defaultValue"',
    ],
    [
      "a value its serverValidation refuses",
      model.text().nullable(),
      {
        type: "text",
        defaultValue: "ab",
        serverValidation: z.string().min(3, "Use at least 3 characters"),
      },
      'field "value" has a "defaultValue" its "serverValidation" refuses: Use at least 3 characters',
    ],
    [
      "a unique column",
      model.text().unique().nullable(),
      { type: "text", defaultValue: "Welcome" },
      'field "value" is unique, so it takes no "defaultValue"',
    ],
  ])("refuses %s", (_case, column, field, message) => {
    expect(() => prepareSample(column, field)).toThrow(message)
  })

  it("refuses a wrong default of a block's field", () => {
    const config = buildTestConfig()
    Object.assign(config.blocks![0].fields!.title, { defaultValue: 1 })

    expect(() => prepareRegistry(config)).toThrow(
      'block "card_grid": field "title" has a "defaultValue" that does not fit it'
    )
  })
})
