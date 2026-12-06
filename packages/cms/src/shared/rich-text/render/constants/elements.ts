import { FORMAT_BITS } from "../../constants/format-bits"
import { NUMBER_LIST_TYPE } from "../../features/ordered-list-feature"
import { BULLET_LIST_TYPE } from "../../features/unordered-list-feature"
import type { RenderKey } from "../types/render-tree"

/**
 * The marks of a text node's `format`, from the outside in: bold, italic, underline, strikethrough,
 * subscript or superscript, then inline code, whose `code` holds only text. The bits are Lexical's.
 */
export const MARKS: { key: RenderKey; bit: number; tag: string }[] = [
  {
    key: "bold",
    bit: FORMAT_BITS.bold,
    tag: "strong",
  },
  {
    key: "italic",
    bit: FORMAT_BITS.italic,
    tag: "em",
  },
  {
    key: "underline",
    bit: FORMAT_BITS.underline,
    tag: "u",
  },
  {
    key: "strikethrough",
    bit: FORMAT_BITS.strikethrough,
    tag: "s",
  },
  {
    key: "subscript",
    bit: FORMAT_BITS.subscript,
    tag: "sub",
  },
  {
    key: "superscript",
    bit: FORMAT_BITS.superscript,
    tag: "sup",
  },
  {
    key: "inlineCode",
    bit: FORMAT_BITS.code,
    tag: "code",
  },
]

/**
 * The node types whose element does not depend on the node. A `Map`, as a stored type such as
 * `constructor` must never reach an object's prototype.
 */
export const FIXED_ELEMENTS = new Map<string, { key: RenderKey; tag: string }>([
  ["paragraph", { key: "paragraph", tag: "p" }],
  ["quote", { key: "quote", tag: "blockquote" }],
  ["listitem", { key: "listitem", tag: "li" }],
])

/** The element of each list type the list features own. */
export const LIST_TAGS = new Map([
  [BULLET_LIST_TYPE, "ul"],
  [NUMBER_LIST_TYPE, "ol"],
])

/**
 * The node types whose element holds nothing: a line break and a horizontal rule. A `Map`, as
 * `FIXED_ELEMENTS` is.
 */
export const EMPTY_ELEMENTS = new Map<string, { key: RenderKey; tag: string }>([
  ["linebreak", { key: "linebreak", tag: "br" }],
  ["horizontalrule", { key: "horizontalRule", tag: "hr" }],
])

/** The elements of the format that hold no content and take no closing tag. */
export const VOID_TAGS = new Set(["br", "hr"])
