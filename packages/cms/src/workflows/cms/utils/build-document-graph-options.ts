import { normalizeLocale } from "@medusajs/framework/utils"
import type { RegistryCollection } from "../../../lib/collection"
import { listDocumentCacheTags } from "./list-document-cache-tags"

type GraphOptions = {
  cache?: { enable: true; tags: string[]; computeAutomaticTags: true }
  locale?: string
}

type GraphOptionsInput = {
  /** Whether to read through the Caching Module. */
  cached?: boolean
  /** The language whose translations Query lays over the base values. */
  locale?: string
}

/**
 * Builds the options a `query.graph` read of a collection's documents takes beside its config. A read in a
 * language passes the locale as Medusa spells it, and a cached read carries the tags of
 * `listDocumentCacheTags` beside the tags of what it found.
 *
 * @param collection - The collection read.
 * @param input - Whether the read is cached, and its language.
 * @returns The options, empty for a read of the database in the base language.
 */
export const buildDocumentGraphOptions = (
  collection: Pick<RegistryCollection, "key">,
  { cached, locale }: GraphOptionsInput
): GraphOptions => {
  const options: GraphOptions = {}
  const normalizedLocale = locale ? normalizeLocale(locale) : undefined

  if (normalizedLocale) {
    options.locale = normalizedLocale
  }

  if (cached) {
    const tags = listDocumentCacheTags(collection, normalizedLocale)

    options.cache = { enable: true, tags, computeAutomaticTags: true }
  }

  return options
}
