import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../lib/collection/admin-shared/types/collection"
import { prepareRegistry } from "../../../../lib/registry/definition/prepare-registry"
import { collectLayoutNames } from "../../../components/manager-form-fields/layout/utils/collect-layout-names"
import type { LayoutItemConfig } from "../../../components/manager-form-fields/layout/types/layout-config"
import {
  buildCreateDefaults,
  buildCreateSchema,
  getCreateFields,
} from "../config"

/**
 * Prepares the test recipe collection with a section laying out the given items, and the recipe's other
 * fields and its area in a second section.
 *
 * @param fields - The first section's layout.
 * @returns The collection, as the Admin reads it.
 */
const buildCollection = (fields: LayoutItemConfig[]) => {
  const config = buildTestConfig()
  const recipeConfig = config.collections[0]
  const laidOut = collectLayoutNames(fields)
  recipeConfig.admin = {
    sections: [
      { key: "cooking", label: "Cooking", fields: fields as never },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(recipeConfig.fields!).filter(
          (name) => !laidOut.includes(name)
        ),
        areas: ["sections"],
      },
    ],
  }

  return prepareRegistry(config).collections
    .recipe as unknown as ClientCollection
}

describe("getCreateFields", () => {
  it("shows the fields required always or at publish", () => {
    expect(
      getCreateFields(buildCollection(["servings"])).map(({ name }) => name)
    ).toEqual(["title", "notes"])
  })

  it("adds the other fields of a component node that edits a required one", () => {
    const names = getCreateFields(
      buildCollection([
        {
          type: "component",
          component: "pair",
          fields: { amount: "servings", text: "notes" },
        },
        { type: "component", component: "flags", fields: ["vegan", "labels"] },
      ])
    ).map(({ name }) => name)

    expect(names).toEqual(
      expect.arrayContaining(["title", "notes", "servings"])
    )
    expect(names).not.toContain("vegan")
  })
})

describe("the values of the create form", () => {
  /** The recipe whose difficulty, on a column that is not nullable, is shown beside the notes. */
  const withDifficulty = buildCollection([
    {
      type: "component",
      component: "pair",
      fields: { level: "difficulty", text: "notes" },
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
    const { document } = buildCreateDefaults(getCreateFields(collection))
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
    expect(buildCreateDefaults(getCreateFields(withDifficulty))).toEqual({
      document: { title: "", difficulty: "easy", notes: "" },
    })
  })

  it("sends an empty field as null, and leaves out those it does not show", () => {
    expect(
      validateForm(buildCollection(["servings"]), { notes: "Simmer" })
    ).toEqual({ body: { title: null, notes: "Simmer" } })
  })

  it("refuses a default the editor emptied on a column that is not nullable", () => {
    expect(
      validateForm(withDifficulty, { notes: "Simmer", difficulty: "" })
    ).toEqual({ errors: ["difficulty: Required"] })
  })

  it("refuses a required slug left empty", () => {
    const collection = buildCollection(["servings"])
    const fields = collection.fields.map((field) =>
      field.kind === "slug" ? { ...field, required: "always" as const } : field
    )

    expect(
      validateForm({ ...collection, fields }, { notes: "Simmer" })
    ).toEqual({
      errors: ["slug: Required"],
    })
  })
})
