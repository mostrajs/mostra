/**
 * Writes where the config of a collection or a block type sits, which opens an error message.
 *
 * @param type - Which of the two it is.
 * @param slug - Its slug.
 * @returns The path, such as `collection "page"`.
 */
export const formatContentTypePath = (
  type: "collection" | "block",
  slug: string
): string => `${type} "${slug}"`
