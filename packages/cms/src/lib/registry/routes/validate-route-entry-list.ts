import { buildConfigError } from "../../config"

/**
 * Checks that a route gives the collections its page shows as a list of one at least.
 *
 * @param collections - The route's `collections`, as the config gave them.
 * @param where - The route's place, for error messages.
 * @throws When the route gives no list, or an empty one.
 */
export function validateRouteEntryList(
  collections: unknown,
  where: string
): asserts collections is unknown[] {
  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(collections) || !collections.length) {
    throw buildConfigError(
      `${where} "collections" must be a list of one collection at least`
    )
  }
}
