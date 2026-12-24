import { buildTestConfig } from "../../../../../../lib/__tests__/fixtures"
import type { Field } from "../../../../../../lib/field/admin-shared/types/field"
import { prepareRegistry } from "../../../../../../lib/registry/definition/prepare-registry"
import { buildFieldDefaults } from "../build-field-defaults"
import { buildMediaFile } from "../../../../../../lib/__tests__/utils/build-media-file"

const registry = prepareRegistry(buildTestConfig())
const mediaFields = registry.collections.post.fields.filter(
  ({ kind }) => kind === "media"
)

describe("buildFieldDefaults, on a field with a default", () => {
  const base = {
    label: "Field",
    searchable: false,
    translatable: false,
    nullable: true,
    multiline: false,
  }
  const fields: Field[] = [
    { ...base, name: "title", kind: "text", defaultValue: "Our shop" },
    { ...base, name: "days", kind: "number", defaultValue: 0 },
    { ...base, name: "visible", kind: "boolean", defaultValue: true },
    {
      ...base,
      name: "opens_at",
      kind: "date",
      defaultValue: "2026-01-31T10:00:00Z",
    },
    { ...base, name: "keywords", kind: "text_list", defaultValue: ["New"] },
    {
      ...base,
      name: "sizes",
      kind: "combobox",
      multiple: true,
      defaultValue: ["s", "m"],
    },
    { ...base, name: "note", kind: "text" },
  ]

  it("starts a new document or block with the defaults, in the shape each input takes", () => {
    expect(buildFieldDefaults(fields)).toEqual({
      title: "Our shop",
      days: 0,
      visible: true,
      opens_at: new Date("2026-01-31T10:00:00Z"),
      keywords: ["New"],
      sizes: ["s", "m"],
      note: "",
    })
  })

  it("keeps a stored field empty, whether it is null or missing", () => {
    const empty = {
      title: "",
      days: null,
      visible: false,
      opens_at: null,
      keywords: [],
      sizes: [],
      note: "",
    }
    const stored = Object.fromEntries(fields.map(({ name }) => [name, null]))

    expect(buildFieldDefaults(fields, stored)).toEqual(empty)
    expect(buildFieldDefaults(fields, {})).toEqual(empty)
  })
})

describe("buildFieldDefaults, on media", () => {
  it("holds each record's stored value where the read put the record", () => {
    expect(
      buildFieldDefaults(mediaFields, {
        cover: buildMediaFile("cover.png"),
        gallery: [buildMediaFile("a.png"), buildMediaFile("b.pdf")],
      })
    ).toEqual({ cover: "cover.png", gallery: ["a.png", "b.pdf"] })
  })

  it("keeps a stored value as it is, and an empty field as the input's empty value", () => {
    expect(
      buildFieldDefaults(mediaFields, { cover: "cover.png", gallery: null })
    ).toEqual({ cover: "cover.png", gallery: [] })
    expect(buildFieldDefaults(mediaFields, {})).toEqual({
      cover: "",
      gallery: [],
    })
  })
})

describe("buildFieldDefaults, on a number", () => {
  const numberFields = [
    {
      name: "reading_time",
      kind: "number" as const,
      label: "Reading time",
      searchable: false,
      translatable: false,
      nullable: true,
      multiline: false,
    },
  ]

  it("keeps an empty number as null, as its input gives it back once emptied", () => {
    expect(buildFieldDefaults(numberFields, {})).toEqual({ reading_time: null })
    expect(buildFieldDefaults(numberFields, { reading_time: 4 })).toEqual({
      reading_time: 4,
    })
  })
})

describe("buildFieldDefaults, on a combobox", () => {
  const config = buildTestConfig()
  config.collections[0].fields!.cover = {
    type: "combobox",
    label: "Cover",
    options: { hook: "covers" },
  }
  const comboboxFields = prepareRegistry(config).collections.post.fields.filter(
    ({ kind }) => kind === "combobox"
  )

  it("keeps the stored values, a list for several and a text for one", () => {
    expect(
      buildFieldDefaults(comboboxFields, {
        product_ids: ["prod_1", "prod_2"],
        cover: "prod_3",
      })
    ).toEqual({ product_ids: ["prod_1", "prod_2"], cover: "prod_3" })
  })

  it("gives an empty combobox of several values an empty list, and of one an empty text", () => {
    expect(
      buildFieldDefaults(comboboxFields, { product_ids: null, cover: null })
    ).toEqual({ product_ids: [], cover: "" })
  })
})

describe("buildFieldDefaults, on rich text", () => {
  const richTextFields = registry.collections.post.fields.filter(
    ({ kind }) => kind === "richtext"
  )
  const document = {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [{ type: "text", text: "a" }] },
      ],
    },
  }

  it("keeps a read document, and starts an empty field at null", () => {
    expect(buildFieldDefaults(richTextFields, { body: document })).toEqual({
      body: document,
    })
    expect(buildFieldDefaults(richTextFields, {})).toEqual({ body: null })
  })
})
