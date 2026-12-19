/** Documents per page of a store list, when neither the request nor the config sets one. */
export const STORE_PAGE_SIZE = 20

/** The most documents a store list answers in one page. */
export const STORE_PAGE_SIZE_MAX = 100

/** The field kinds a store list filters by. */
export const STORE_FILTER_KINDS = [
  "boolean",
  "date",
  "relationship",
  "select",
  "combobox",
  "text_list",
]
