import { buildTestConfig } from "../../../../../lib/__tests__/fixtures"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared/types/collection"
import { z } from "@medusajs/framework/zod"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { buildEditDefaults } from "../utils/build-edit-defaults"
import { buildEditSchema } from "../utils/build-edit-schema"
import { buildClientCollection } from "../../../../../lib/__tests__/utils/build-client-collection"
import { LayoutNodeType } from "../../../../../shared/layout/constants/layout-node-type"

/**
 * Prepares the test post as the Admin receives it, with its title in one tab, and its reading time and its
 * status, made required, in another.
 *
 * @param ownScope - Whether the second tab is a validation scope of its own.
 * @returns The collection.
 */
const buildPostWithTabs = (ownScope: boolean): ClientCollection => {
  const config = buildTestConfig()
  const post = config.collections.find(({ slug }) => slug === "post")!
  const laidOut = ["title", "reading_time", "status"]
  Object.assign(post.fields!.status, { serverValidation: z.string() })
  post.admin = {
    sections: [
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: LayoutNodeType.TABS,
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "Delivery",
                fields: ["reading_time", "status"],
                ...(ownScope && { validationScope: true as const }),
              },
            ],
          },
        ],
      },
      {
        key: "rest",
        label: "Rest",
        fields: Object.keys(post.fields!).filter(
          (name) => !laidOut.includes(name)
        ),
        areas: ["sections"],
      },
    ],
  }

  return buildClientCollection(config, "post")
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
    title: "Hello",
    notes: "Review",
    layout: "standard",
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
    expect(findErrors(buildPostWithTabs(true), { title: "Welcome" })).toEqual(
      []
    )
  })

  it("refuses a changed scope without its required field", () => {
    expect(findErrors(buildPostWithTabs(true), { reading_time: 2 })).toEqual([
      "status",
    ])
  })

  it("refuses a required field of another tab of the same scope", () => {
    expect(findErrors(buildPostWithTabs(false), { title: "Welcome" })).toEqual([
      "status",
    ])
  })

  it("refuses an untouched form with an empty required field", () => {
    expect(findErrors(buildPostWithTabs(false), {})).toEqual(["status"])
  })

  it("passes once the editor empties the whole tab, one field after the other", () => {
    const stored = {
      title: "Hello",
      notes: "Review",
      reading_time: 4,
      status: "reviewed",
    }

    expect(
      findErrors(
        buildPostWithTabs(true),
        { reading_time: null, status: "" },
        stored
      )
    ).toEqual([])
    expect(
      findErrors(
        buildPostWithTabs(true),
        { status: "" },
        { ...stored, reading_time: null }
      )
    ).toEqual([])
    expect(findErrors(buildPostWithTabs(true), { status: "" }, stored)).toEqual(
      ["status"]
    )
  })
})
