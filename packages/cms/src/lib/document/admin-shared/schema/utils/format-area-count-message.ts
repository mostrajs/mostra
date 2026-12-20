/**
 * Writes the message of an area with too few or too many blocks.
 *
 * @param limit - The limit the area breaks: its `minRows` or its `maxRows`.
 * @param count - The limit's number of blocks.
 * @returns The message, with the blocks in the number it counts.
 */
export const formatAreaCountMessage = (
  limit: "minRows" | "maxRows",
  count: number
): string =>
  `${limit === "minRows" ? "Add at least" : "Keep at most"} ${count} ${count === 1 ? "block" : "blocks"}`
