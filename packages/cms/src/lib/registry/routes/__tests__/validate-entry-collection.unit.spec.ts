import type { PreparedCollection } from "../../../collection"
import type { CollectionConfig } from "../../../config"
import { validateEntryCollection } from "../validate-entry-collection"

const WHERE = 'admin "routes" route "links" collection "link"'

const TABLE = { columns: [{ field: "label" }] }

/**
 * Builds a prepared collection with the parts the check reads.
 *
 * @param overrides - The parts to change.
 * @returns The collection.
 */
const buildCollection = (
  overrides: Partial<PreparedCollection> = {}
): PreparedCollection =>
  ({
    slug: "link",
    admin: { table: TABLE },
    ...overrides,
  }) as PreparedCollection

/**
 * Builds a collection's config with the slug the check matches on.
 *
 * @param slug - The collection's slug.
 * @returns The config.
 */
const buildCollectionConfig = (slug: string): CollectionConfig =>
  ({ slug }) as CollectionConfig

describe("validateEntryCollection", () => {
  it("returns the collection, its config and its table", () => {
    const link = buildCollection()
    const linkConfig = buildCollectionConfig("link")

    expect(
      validateEntryCollection("link", { link }, [linkConfig], WHERE)
    ).toEqual({ target: link, targetConfig: linkConfig, table: TABLE })
  })

  it("rejects a slug no collection has", () => {
    expect(() => validateEntryCollection("missing", {}, [], WHERE)).toThrow(
      `${WHERE} "collection" "missing" is not a collection`
    )
  })

  it("rejects a singleton, which has no table", () => {
    const siteSettings = buildCollection({
      slug: "site_settings",
      admin: {} as PreparedCollection["admin"],
    })

    expect(() =>
      validateEntryCollection(
        "site_settings",
        { site_settings: siteSettings },
        [buildCollectionConfig("site_settings")],
        WHERE
      )
    ).toThrow(
      `${WHERE} cannot show the singleton "site_settings", which has no table`
    )
  })
})
