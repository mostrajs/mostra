/** The node types that sit inside a line of text. */
const INLINE_TYPES = ["text", "tab", "linebreak", "link", "autolink"]

/**
 * Per node type, the types it may hold; a type missing here holds nothing. A type neither plain nor
 * registered by a feature is refused wherever it sits.
 */
export const CHILD_TYPES: Record<string, string[]> = {
  root: ["paragraph", "heading", "quote", "list", "horizontalrule"],
  paragraph: INLINE_TYPES,
  heading: INLINE_TYPES,
  quote: INLINE_TYPES,
  list: ["listitem"],
  listitem: [...INLINE_TYPES, "list"],
  link: ["text", "tab", "linebreak"],
  autolink: ["text", "tab", "linebreak"],
}

/** The node types every field takes, which no feature registers. */
export const PLAIN_TYPES = ["paragraph", "text", "tab", "linebreak"]
