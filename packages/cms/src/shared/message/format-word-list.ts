/**
 * Writes words as a list in a sentence: `a, b and c`.
 *
 * @param words - The words.
 * @param conjunction - The word before the last one.
 * @returns The list, or an empty text for no words.
 */
export const formatWordList = (
  words: string[],
  conjunction: "and" | "or"
): string =>
  words.length > 1
    ? `${words.slice(0, -1).join(", ")} ${conjunction} ${words[words.length - 1]}`
    : (words[0] ?? "")
