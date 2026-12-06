import { FORMAT_NAMES } from "./constants/validation-messages"
import { formatWordList } from "../../message/format-word-list"
import { FORMAT_BITS } from "../constants/format-bits"
import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import { UNREADABLE_NODE_MESSAGE } from "../constants/unreadable-node"
import type { Path } from "./types/validation-error"

/** Every bit Lexical gives a format; a `format` past them holds a bit no format has. */
const KNOWN_FORMATS = Object.values(FORMAT_BITS).reduce(
  (bits: number, bit) => bits | bit,
  0
)

/** Subscript and superscript together, which no text can be at once. */
const SUBSCRIPT_AND_SUPERSCRIPT =
  FORMAT_BITS.subscript | FORMAT_BITS.superscript

/**
 * Builds the message of a `format` holding bits the field does not allow, naming each format. Each
 * bit up to `KNOWN_FORMATS` has a name, and a bit past them is refused before.
 *
 * @param bits - The refused bits.
 * @returns The message.
 */
const buildRefusedFormatsMessage = (bits: number): string => {
  const names = FORMAT_NAMES.filter(([bit]) => bits & bit).map(
    ([, name]) => name
  )

  return `Remove the ${formatWordList(names, "and")} formatting: this field does not allow it`
}

/**
 * Checks a `format` or a `textFormat`: a whole number of Lexical's bits, holding only those the field
 * allows, and never subscript with superscript.
 *
 * @param context - The check, with its errors.
 * @param format - The value; nothing when the node leaves it out.
 * @param path - The node's path.
 */
export const validateTextFormat = (
  context: ValidationContext,
  format: unknown,
  path: Path
): void => {
  if (format === undefined) {
    return
  }

  if (
    !Number.isInteger(format) ||
    (format as number) < 0 ||
    (format as number) > KNOWN_FORMATS
  ) {
    pushError(context, path, UNREADABLE_NODE_MESSAGE)
    return
  }

  const refused = (format as number) & ~context.allowedFormats

  if (refused) {
    pushError(context, path, buildRefusedFormatsMessage(refused))
  }

  // A field without one of the two already refuses its bit, and removing it fixes both errors.
  if (
    ((format as number) & SUBSCRIPT_AND_SUPERSCRIPT) ===
      SUBSCRIPT_AND_SUPERSCRIPT &&
    !(refused & SUBSCRIPT_AND_SUPERSCRIPT)
  ) {
    pushError(context, path, "Use subscript or superscript, not both")
  }
}
