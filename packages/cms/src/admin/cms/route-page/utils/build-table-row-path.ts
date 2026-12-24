import { buildPath } from "../../common/route/utils/build-path"

/**
 * Builds the path of the drawer that edits a row of a drawer-edited list's table, over the route's page
 * the table stands on.
 *
 * @param routeSlug - The slug of the route whose page shows the table.
 * @param tableKey - The table's key on the page, its list's entry key.
 * @param id - The row's document id.
 * @returns The Admin path of the drawer.
 */
export const buildTableRowPath = (
  routeSlug: string | undefined,
  tableKey: string,
  id: string
) => buildPath(routeSlug, "tables", tableKey, id, "edit")
