/** Letters that Unicode does not decompose into a base letter and a mark. */
export const LETTER_REPLACEMENTS: Record<string, string> = {
  ł: "l",
  ß: "ss",
  æ: "ae",
  ø: "o",
  đ: "d",
}
