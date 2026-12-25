/**
 * What a button of a collection's page does: `CREATE` opens a new document, `COLLECTION` and `ROUTE` open
 * the page of a collection or a route, `LINK` opens an Admin path.
 */
export enum ActionType {
  CREATE = "create",
  COLLECTION = "collection",
  ROUTE = "route",
  LINK = "link",
}
