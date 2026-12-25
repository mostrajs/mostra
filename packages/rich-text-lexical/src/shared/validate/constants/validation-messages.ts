import { FORMAT_BITS } from "../../constants/format-bits"
import { MAX_DEPTH } from "../../constants/max-depth"

/** The message of a value that is not a document at all. */
export const NOT_A_DOCUMENT_MESSAGE = "This value is not a rich text document"

/** The message of a node deeper than a document may nest, which a renderer would drop. */
export const DEPTH_MESSAGE = `Move this element up: rich text nests at most ${MAX_DEPTH} levels`

/** Per node type features register, the message of a node of it no feature owns. */
export const UNOWNED_NODE_MESSAGES: Record<string, string> = {
  list: "Use a bulleted or a numbered list",
}

/** Each text format by its bit, with the word a message names it by. */
export const FORMAT_NAMES: [number, string][] = [
  [FORMAT_BITS.bold, "bold"],
  [FORMAT_BITS.italic, "italic"],
  [FORMAT_BITS.strikethrough, "strikethrough"],
  [FORMAT_BITS.underline, "underline"],
  [FORMAT_BITS.code, "inline code"],
  [FORMAT_BITS.subscript, "subscript"],
  [FORMAT_BITS.superscript, "superscript"],
  [FORMAT_BITS.highlight, "highlight"],
  [FORMAT_BITS.lowercase, "lowercase"],
  [FORMAT_BITS.uppercase, "uppercase"],
  [FORMAT_BITS.capitalize, "capitalize"],
]
