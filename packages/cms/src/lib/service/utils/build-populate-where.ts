import { isPlainObject } from "../../../shared/object/is-plain-object"
import type { PopulateWhere } from "../types/query-context"
import type { ReadConfig } from "../types/read-arguments"

/**
 * Builds a copy of a read's config with conditions on the related rows in `config.options.populateWhere`,
 * over what is there: a relation's condition joins the one the config holds, and its own keys win. A
 * `populateWhere` that is no object, such as MikroORM's `"all"`, gives way to the conditions.
 *
 * @param config - The read's config.
 * @param populateWhere - The conditions, by relation.
 * @returns A copy of the config with the conditions.
 */
export const buildPopulateWhere = (
  config: ReadConfig,
  populateWhere: PopulateWhere
): ReadConfig => {
  const options = config.options ?? {}
  const current = isPlainObject(options.populateWhere)
    ? options.populateWhere
    : {}
  const conditions: Record<string, unknown> = { ...current }

  for (const [relation, condition] of Object.entries(populateWhere)) {
    const held = isPlainObject(current[relation]) ? current[relation] : {}

    conditions[relation] = { ...held, ...condition }
  }

  return { ...config, options: { ...options, populateWhere: conditions } }
}
