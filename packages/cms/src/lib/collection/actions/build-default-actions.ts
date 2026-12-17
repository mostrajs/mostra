import type { CollectionAction } from "../../config/types/collection"

/**
 * Builds a list collection's default actions: a `route` button per child of its route, in order, then
 * **Create**.
 *
 * @param children - The slugs of the routes under the collection's, when its route shows it alone.
 * @returns The defaults.
 */
export const buildDefaultActions = (children: string[]): CollectionAction[] => [
  ...children.map((child) => ({ type: "route" as const, route: child })),
  { type: "create" },
]
