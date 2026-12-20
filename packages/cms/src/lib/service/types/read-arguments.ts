/** The filters a generated `list` or `listAndCount` method takes, Query's context under `context`. */
export type ReadFilters = Record<string, unknown>

/** The config a generated `list` or `listAndCount` method takes, MikroORM's find options under `options`. */
export type ReadConfig = Record<string, unknown> & {
  options?: Record<string, unknown>
}

/** What a generated `list` or `listAndCount` method is called with, but its shared context. */
export type ReadArguments = {
  filters: ReadFilters
  config: ReadConfig
}
