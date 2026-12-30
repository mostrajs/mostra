import { LINK, type Transformer } from "@lexical/markdown"

/** The characters that make italic alone and bold doubled. */
const MARK_CHARACTERS = ["*", "_"]

/**
 * Reads a line's code spans as Lexical does: a run of backticks up to the next run of its length. The
 * group is there for a code span alone, not for an escaped character or a run that opens nothing.
 */
const CODE_SPAN_REGEXP = /\\(?:`+|.)|(`+)(?:[^`]|[^`].*?[^`])\1(?!`)|`+/g

/** Reads a line's links with Lexical's own expression. The first group, a link's text, is there for a link alone. */
const LINK_REGEXP = new RegExp(`\\\\.|${LINK.importRegExp?.source}`, "g")

/** Reads a line's runs of one mark. The group is there for a run alone, not for an escaped character. */
const MARK_RUN_REGEXP = /\\.|(\*+|_+)/g

const PUNCTUATION_REGEXP = /[!-/:-@[-`{-~]/

/** A part of a line: its first character, and the one after its last. */
type LineRange = { start: number; end: number }

/** A run of one mark: its place in the line, its character, and what it can do there. */
type MarkRun = LineRange & {
  character: string
  canOpen: boolean
  canClose: boolean
}

/**
 * Tells whether the field reads a text format by a mark.
 *
 * @param transformers - What the field reads.
 * @param tag - The mark, such as `**`.
 * @returns Whether it does.
 */
const hasTag = (transformers: Transformer[], tag: string): boolean =>
  transformers.some(
    (transformer) =>
      transformer.type === "text-format" && transformer.tag === tag
  )

/**
 * Lists the parts of a line where a mark is no format: its code spans in a field with inline code, and
 * its links' addresses in a field with links.
 *
 * @param line - The line.
 * @param transformers - What the field reads.
 * @returns The parts.
 */
const listLiteralRanges = (
  line: string,
  transformers: Transformer[]
): LineRange[] => {
  const ranges: LineRange[] = []

  if (hasTag(transformers, "`")) {
    for (const match of line.matchAll(CODE_SPAN_REGEXP)) {
      if (match[1]) {
        ranges.push({ start: match.index, end: match.index + match[0].length })
      }
    }
  }

  if (transformers.includes(LINK)) {
    for (const match of line.matchAll(LINK_REGEXP)) {
      if (match[1]) {
        const addressStart = match.index + `[${match[1]}]`.length

        ranges.push({ start: addressStart, end: match.index + match[0].length })
      }
    }
  }

  return ranges
}

/**
 * Tells whether a run of marks leans on the text on one side of it, by the rule of CommonMark that
 * Lexical follows: no space on that side, and punctuation there only with a space or punctuation on
 * the other.
 *
 * @param inner - The character on that side, empty at the line's edge.
 * @param outer - The character on the other side, empty at the line's edge.
 * @returns Whether it does.
 */
const isLeaningOn = (inner: string, outer: string): boolean => {
  if (!inner.trim()) {
    return false
  }

  return (
    !PUNCTUATION_REGEXP.test(inner) ||
    !outer.trim() ||
    PUNCTUATION_REGEXP.test(outer)
  )
}

/**
 * Reads a run of marks: whether it can open a format and whether it can close one. A run of `_` between
 * two letters does neither.
 *
 * @param line - The line.
 * @param range - The run's place in the line.
 * @returns The run.
 */
const buildMarkRun = (line: string, { start, end }: LineRange): MarkRun => {
  const character = line.charAt(start)
  const before = line.charAt(start - 1)
  const after = line.charAt(end)
  const leansRight = isLeaningOn(after, before)
  const leansLeft = isLeaningOn(before, after)
  const isUnderscore = character === "_"

  return {
    start,
    end,
    character,
    canOpen:
      leansRight &&
      (!isUnderscore || !leansLeft || PUNCTUATION_REGEXP.test(before)),
    canClose:
      leansLeft &&
      (!isUnderscore || !leansRight || PUNCTUATION_REGEXP.test(after)),
  }
}

/**
 * Lists a line's runs of the given marks that can open or close a format.
 *
 * @param line - The line.
 * @param characters - The marks.
 * @param literalRanges - The parts of the line where a mark is no format.
 * @returns The runs, in order.
 */
const listMarkRuns = (
  line: string,
  characters: string[],
  literalRanges: LineRange[]
): MarkRun[] =>
  [...line.matchAll(MARK_RUN_REGEXP)]
    .filter((match) => match[1] && characters.includes(match[1].charAt(0)))
    .map(({ 0: run, index }) =>
      buildMarkRun(line, { start: index, end: index + run.length })
    )
    .filter(({ canOpen, canClose }) => canOpen || canClose)
    .filter(
      ({ start }) =>
        !literalRanges.some(
          (range) => start >= range.start && start < range.end
        )
    )

/**
 * Escapes a run of marks in pairs. A mark left over stays a mark, on the side of the text the run
 * formats.
 *
 * @param run - The run.
 * @param isClosing - Whether the run closes a format, so its text is before it.
 * @returns The run, escaped.
 */
const escapeMarkRun = (
  { character, start, end }: MarkRun,
  isClosing: boolean
): string => {
  const length = end - start
  const leftOver = length % 2 ? character : ""
  const escapedMarks = `\\${character}`.repeat(length - leftOver.length)

  return isClosing ? leftOver + escapedMarks : escapedMarks + leftOver
}

/**
 * Escapes the doubled marks of a line.
 *
 * @param line - The line.
 * @param characters - The marks the field reads alone but not doubled.
 * @param transformers - What the field reads.
 * @returns The line.
 */
const escapeLine = (
  line: string,
  characters: string[],
  transformers: Transformer[]
): string => {
  const literalRanges = listLiteralRanges(line, transformers)
  const openCharacters = new Set<string>()
  let escapedLine = ""
  let position = 0

  for (const run of listMarkRuns(line, characters, literalRanges)) {
    const { character, canOpen, canClose } = run
    // A run between two letters can do both. It closes what an earlier run opened, or else it opens.
    const isClosing = canClose && (!canOpen || openCharacters.has(character))

    escapedLine += line.slice(position, run.start)
    escapedLine += escapeMarkRun(run, isClosing)
    position = run.end

    if (isClosing) {
      openCharacters.delete(character)
    } else {
      openCharacters.add(character)
    }
  }

  return escapedLine + line.slice(position)
}

/**
 * Escapes the bold marks of a Markdown text for a field with italic and no bold. Lexical would read
 * `**` as `*` twice there and make the text italic. Escaped, the marks stay in the text as they were
 * written. A field that reads both, or neither, gets the text back unchanged.
 *
 * Of an odd run, the one mark beside the text stays a mark, so `***x***` gives an italic `x` between
 * two `**`.
 *
 * @param markdown - The text.
 * @param transformers - What the field reads.
 * @returns The text for Lexical's import with the same transformers.
 */
export const escapeUnreadMarks = (
  markdown: string,
  transformers: Transformer[]
): string => {
  const characters = MARK_CHARACTERS.filter(
    (character) =>
      hasTag(transformers, character) &&
      !hasTag(transformers, character.repeat(2))
  )

  if (!characters.length) {
    return markdown
  }

  return markdown
    .split("\n")
    .map((line) => escapeLine(line, characters, transformers))
    .join("\n")
}
