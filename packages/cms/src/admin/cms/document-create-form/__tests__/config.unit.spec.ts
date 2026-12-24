import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { listLayoutNames } from "../../../components/manager-form-fields/layout/utils/list-layout-names"
import type { LayoutItemConfig } from "../../../components/manager-form-fields/layout/types/layout-config"
import {
  buildCreateDefaults,
  buildCreateSchema,
  listCreateFields,
} from "../config"
import { FieldRequired } from "../../../../shared/field/constants/field-required"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"

/**
 * Prepares the test post collection with a section laying out the given items, and the post's other
 * fields and its area in a second section.
 *
 * @param fields - The first section's layout.
 * @returns The collection, as the Admin reads it.
 */
const buildCollection = (fields: LayoutItemConfig[]) => {
  const config = buildTestConfig()
  const postConfig = config.collections[0]
  const laidOut = listLayoutNames(fields)
  postConfig.admin = {
    sections: [
      { key: "writing", label: "Writing", fields: fields as never },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(postConfig.fields!).filter(
          (name) => !laidOut.includes(name)
        ),
        areas: ["sections"],
      },
    ],
  }

  return prepareRegistry(config).collections.post as unknown as ClientCollection
}

describe("listCreateFields", () => {
  it("shows the fields required always or at publish", () => {
    expect(
      listCreateFields(buildCollection(["reading_time"])).map(
        ({ name }) => name
      )
    ).toEqual(["title", "notes"])
  })

  it("adds the other fields of a component node that edits a required one", () => {
    const names = listCreateFields(
      buildCollection([
        {
          type: LayoutNodeType.COMPONENT,
          component: "pair",
          fields: { amount: "reading_time", text: "notes" },
        },
        {
          type: LayoutNodeType.COMPONENT,
          component: "flags",
          fields: ["featured", "keywords"],
        },
      ])
    ).map(({ name }) => name)

    expect(names).toEqual(
      expect.arrayContaining(["title", "notes", "reading_time"])
    )
    expect(names).not.toContain("featured")
  })
})

describe("the values of the create form", () => {
  /** The post whose layout, on a column that is not nullable, is shown beside the notes. */
  const withLayout = buildCollection([
    {
      type: LayoutNodeType.COMPONENT,
      component: "pair",
      fields: { level: "layout", text: "notes" },
    },
  ])

  /**
   * Checks the form's values as its resolver does.
   *
   * @param collection - The collection.
   * @param changes - What the editor changed since the form opened.
   * @returns The body to send, or the errors by field.
   */
  const validateForm = (
    collection: ClientCollection,
    changes: Record<string, unknown>
  ) => {
    const { document } = buildCreateDefaults(listCreateFields(collection))
    const result = buildCreateSchema(collection).safeParse({
      document: { ...document, ...changes },
    })

    return result.success
      ? { body: result.data.document }
      : {
          errors: result.error.issues.map(
            ({ path, message }) => `${path[1] as string}: ${message}`
          ),
        }
  }

  it("starts with the default of each field it shows", () => {
    expect(buildCreateDefaults(listCreateFields(withLayout))).toEqual({
      document: { title: "", layout: "standard", notes: "" },
    })
  })

  it("sends an empty field as null, and leaves out those it does not show", () => {
    expect(
      validateForm(buildCollection(["reading_time"]), { notes: "Review" })
    ).toEqual({ body: { title: null, notes: "Review" } })
  })

  it("refuses a default the editor emptied on a column that is not nullable", () => {
    expect(validateForm(withLayout, { notes: "Review", layout: "" })).toEqual({
      errors: ["layout: Required"],
    })
  })

  it("refuses a required slug left empty", () => {
    const collection = buildCollection(["reading_time"])
    const fields = collection.fields.map((field) =>
      field.kind === "slug"
        ? { ...field, required: FieldRequired.ALWAYS }
        : field
    )

    expect(
      validateForm({ ...collection, fields }, { notes: "Review" })
    ).toEqual({
      errors: ["slug: Required"],
    })
  })
})
