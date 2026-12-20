import { camelToSnakeCase, singularize } from "@medusajs/framework/utils"

/**
 * Names the key under which the CMS holds the ids of a `manyToMany`'s documents, the way Medusa names a
 * `belongsTo`'s foreign key: `tags` as `tag_ids`, `relatedTags` as `related_tag_ids`.
 *
 * @param relation - The relation's property.
 * @returns The key.
 */
export const formatIdsKey = (relation: string): string =>
  camelToSnakeCase(`${singularize(relation)}Ids`)
