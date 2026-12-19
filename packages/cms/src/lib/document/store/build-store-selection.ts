import type {
  CollectionRelation,
  RegistryCollection,
} from "../../collection/types/collection"
import type { StoreSelection } from "../types/store-selection"
import type { Registry } from "../../registry/types/registry"
import { pushAreaPath } from "./utils/push-area-path"
import { pushRelationPath } from "./utils/push-relation-path"

/**
 * Finds a collection's relation to a registered collection by its name, never a key of the map's prototype,
 * such as `constructor`.
 *
 * @param relations - The collection's relations.
 * @param name - The first segment of a path.
 * @returns The relation, or `undefined` when the name is none.
 */
const findRelation = (
  relations: Record<string, CollectionRelation>,
  name: string
): CollectionRelation | undefined =>
  Object.prototype.hasOwnProperty.call(relations, name)
    ? relations[name]
    : undefined

/**
 * Turns the fields Medusa resolved for a store request into what the store answers. The fields are its
 * `req.queryConfig.fields`, after `allowed`. The answer has the document's columns, each area named with the
 * block types and fields named in it, a block's areas included, each relation to a registered collection
 * named with the columns named of its target, and the other paths, such as a project's own link.
 *
 * An area's path names the area, the block type and the field: `sections` or `sections.*` the whole area,
 * `sections.hero` or `sections.hero.*` its hero blocks whole, `sections.hero.title` one field, and
 * `sections.grid.items.grid_item.title` a field inside a block's area. A whole area or type is every public
 * field and every area, down to `maxDepth`, so a hidden field is never in it. A column is one of the
 * collection's allowed `storeColumns`, the list `allowed` starts from too. `id` is always one.
 *
 * A relation's path names the relation and one column of its target, one level deep: `tags` or `tags.*`
 * the columns the store answers of a tag by default, `tags.name` its name, as `pushRelationPath` reads it.
 * Any other path to the relation is left out, so a related document never answers a hidden field or an
 * area.
 *
 * @param registry - The registry.
 * @param collection - The document's collection.
 * @param fields - The resolved fields.
 * @returns The selection.
 */
export const buildStoreSelection = (
  registry: Registry,
  collection: Pick<
    RegistryCollection,
    "fields" | "areas" | "storeColumns" | "relations"
  >,
  fields: string[]
): StoreSelection => {
  const columns = new Set(collection.storeColumns.allowed)
  const fieldNames = new Set(collection.fields.map(({ name }) => name))
  const selection: StoreSelection = {
    columns: ["id"],
    areas: {},
    relations: {},
    paths: [],
  }

  for (const field of fields) {
    const segments = field.replace(/\.\*$/, "").split(".")
    const area = collection.areas.find(({ name }) => name === segments[0])
    const relation = findRelation(collection.relations, segments[0])

    if (area) {
      selection.areas[area.name] ??= {}
      pushAreaPath(
        registry,
        selection.areas[area.name],
        area,
        segments.slice(1),
        1
      )
    } else if (relation) {
      pushRelationPath(
        registry,
        selection.relations,
        segments[0],
        relation.target,
        segments.slice(1)
      )
    } else if (segments.length === 1 && columns.has(segments[0])) {
      selection.columns = [...new Set([...selection.columns, segments[0]])]
    } else if (!fieldNames.has(segments[0])) {
      // A hidden field is never answered as a path, even when code of the project names it.
      selection.paths.push(field)
    }
  }

  return selection
}
