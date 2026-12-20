import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { z } from "@medusajs/framework/zod"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { buildEditDefaults } from "../utils/build-edit-defaults"
import { buildEditSchema } from "../utils/build-edit-schema"
import { buildClientCollection } from "../../../../../lib/__tests__/utils/build-client-collection"

/**
 * Prepares the test recipe as the Admin receives it, with its title in one tab, and its servings and its
 * status, made required, in another.
 *
 * @param ownScope - Whether the second tab is a validation scope of its own.
 * @returns The collection.
 */
const buildRecipeWithTabs = (ownScope: boolean): ClientCollection => {
  const config = buildTestConfig()
  const recipe = config.collections.find(({ slug }) => slug === "recipe")!
  const laidOut = ["title", "servings", "status"]
  Object.assign(recipe.fields!.status, { serverValidation: z.string() })
  recipe.admin = {
    sections: [
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: "tabs",
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "Delivery",
                fields: ["servings", "status"],
                ...(ownScope && { validationScope: true as const }),
              },
            ],
          },
        ],
      },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(recipe.fields!).filter(
          (name) => !laidOut.includes(name)
        ),
        areas: ["sections"],
      },
    ],
  }

  return buildClientCollection(config, "recipe")
}

/**
 * Checks a form as its resolver does: the scopes the editor changed, by the form's schema.
 *
 * @param collection - The collection.
 * @param changes - The editor's changes to the document.
 * @param stored - The document, with every column that is not nullable. One without its required status
 * when left out.
 * @returns The names of the fields with an error.
 */
const findErrors = (
  collection: ClientCollection,
  changes: Record<string, unknown>,
  stored: Record<string, unknown> = {
    title: "Soup",
    notes: "Simmer",
    difficulty: "easy",
  }
) => {
  const { document } = buildEditDefaults(collection, stored)
  const picked = pickChangedScopes(
    collection,
    { ...document, ...changes },
    document,
    {}
  )
  const result = buildEditSchema(collection).safeParse({
    document: picked,
  })

  return (result.error?.issues ?? []).map(({ path }) => path[1])
}

describe("the form's check of the changed scopes", () => {
  it("passes while an unchanged scope misses a required field", () => {
    expect(findErrors(buildRecipeWithTabs(true), { title: "Stew" })).toEqual([])
  })

  it("refuses a changed scope without its required field", () => {
    expect(findErrors(buildRecipeWithTabs(true), { servings: 2 })).toEqual([
      "status",
    ])
  })

  it("refuses a required field of another tab of the same scope", () => {
    expect(findErrors(buildRecipeWithTabs(false), { title: "Stew" })).toEqual([
      "status",
    ])
  })

  it("refuses an untouched form with an empty required field", () => {
    expect(findErrors(buildRecipeWithTabs(false), {})).toEqual(["status"])
  })

  it("passes once the editor empties the whole tab, one field after the other", () => {
    const stored = {
      title: "Soup",
      notes: "Simmer",
      servings: 4,
      status: "tested",
    }

    expect(
      findErrors(
        buildRecipeWithTabs(true),
        { servings: null, status: "" },
        stored
      )
    ).toEqual([])
    expect(
      findErrors(
        buildRecipeWithTabs(true),
        { status: "" },
        { ...stored, servings: null }
      )
    ).toEqual([])
    expect(
      findErrors(buildRecipeWithTabs(true), { status: "" }, stored)
    ).toEqual(["status"])
  })
})
