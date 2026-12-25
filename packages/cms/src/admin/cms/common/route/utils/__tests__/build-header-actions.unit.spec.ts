import { buildHeaderActions } from "../build-header-actions"
import type { CollectionAction } from "../../../../../../lib/config/admin-shared/types/collection"
import { ActionType } from "../../../../../../lib/config/admin-shared/constants/action-type"
import { EditMode } from "../../../../../../lib/config/admin-shared/constants/edit-mode"

/**
 * Builds a collection as far as the util reads it, on a route of its own.
 *
 * @param slug - The collection's slug.
 * @param route - The slug of its route.
 * @param singleton - Whether it holds one document.
 * @returns The collection.
 */
const buildCollection = (slug: string, route: string, singleton = false) => ({
  slug,
  singleton,
  labels: { singular: `${slug} one`, plural: `${slug} all` },
  admin: { route, edit: EditMode.PAGE as const, actions: [], sections: [] },
})

/**
 * Builds the collection whose table shows the buttons.
 *
 * @param actions - Its resolved actions.
 * @returns The collection.
 */
const buildCollectionWithActions = (actions: CollectionAction<string>[]) => ({
  admin: {
    route: "pages",
    edit: EditMode.PAGE as const,
    actions,
    sections: [],
  },
})

describe("buildHeaderActions", () => {
  const targets = {
    collections: [
      buildCollection("page", "pages"),
      buildCollection("page_settings", "settings", true),
      buildCollection("redirect", "redirects"),
    ],
    routes: [{ slug: "site", label: "Site" }],
  }

  it("turns each action into a button, in the actions' order, a collection's and a route's at the route's page", () => {
    expect(
      buildHeaderActions(
        buildCollectionWithActions([
          { type: ActionType.LINK, label: "Import", to: "/import-pages" },
          { type: ActionType.COLLECTION, collection: "page_settings" },
          { type: ActionType.COLLECTION, collection: "redirect" },
          { type: ActionType.ROUTE, route: "site" },
          { type: ActionType.CREATE },
        ]),
        "page",
        targets,
        "Create"
      )
    ).toEqual([
      { label: "Import", to: "/import-pages" },
      { label: "page_settings one", to: "/cms/settings" },
      { label: "redirect all", to: "/cms/redirects" },
      { label: "Site", to: "/cms/site" },
      { label: "Create", to: "tables/page/create" },
    ])
  })

  it("leaves out an action naming a collection or a route the lists lack", () => {
    expect(
      buildHeaderActions(
        buildCollectionWithActions([
          { type: ActionType.COLLECTION, collection: "gone" },
          { type: ActionType.ROUTE, route: "gone" },
        ]),
        "page",
        targets,
        "Create"
      )
    ).toEqual([])
  })

  it("shows no button for a collection without actions", () => {
    expect(
      buildHeaderActions(
        buildCollectionWithActions([]),
        "page",
        targets,
        "Create"
      )
    ).toEqual([])
  })
})
