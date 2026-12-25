import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_CRITICAL,
  defineExtension,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  type AnyLexicalCommand,
  type LexicalEditor,
  safeCast,
  type TextFormatType,
} from "lexical"
import { FEATURE_DEFINITIONS } from "../../../../../../../shared/rich-text/features/feature-definitions"
import type { ResolvedRichTextFeature } from "../../../../../../../shared/rich-text/types/feature"

/** What the guard lets through and what it refuses. */
export type FeatureGuardConfig = {
  /** The field's features, whose text formats it lets through. */
  features: readonly ResolvedRichTextFeature[]
  /** The commands of the features the field lacks, such as a list's insert command. */
  refusedCommands: AnyLexicalCommand[]
}

/**
 * Tells whether a text format command removes the format. Lexical toggles a format against the
 * selection's own, which at a caret is what it types with and over a range what all the selected
 * text shares.
 *
 * @param format - The format the command toggles.
 * @returns Whether the command takes the format away.
 */
const $isRemovingFormat = (format: TextFormatType): boolean => {
  const selection = $getSelection()

  return $isRangeSelection(selection) && selection.hasFormat(format)
}

/**
 * Registers the guard's handlers, each returning `true` to stop a command the field does not take.
 *
 * @param editor - The editor.
 * @param config - The field's features and the commands it refuses.
 * @returns What unregisters them.
 */
const registerFeatureGuard = (
  editor: LexicalEditor,
  { features, refusedCommands }: FeatureGuardConfig
): (() => void) => {
  // Lexical's names of the field's formats, which are not always the features' keys.
  const formats: TextFormatType[] = features.flatMap(({ key }) => {
    const { textFormat } = FEATURE_DEFINITIONS[key]

    return textFormat ? [textFormat] : []
  })
  const unregisters = [
    editor.registerCommand(
      FORMAT_TEXT_COMMAND,
      (format) => !formats.includes(format) && !$isRemovingFormat(format),
      COMMAND_PRIORITY_CRITICAL
    ),
    // No feature aligns text; clearing an alignment a stored document holds is let through.
    editor.registerCommand(
      FORMAT_ELEMENT_COMMAND,
      (format) => format !== "",
      COMMAND_PRIORITY_CRITICAL
    ),
    ...refusedCommands.map((command) =>
      editor.registerCommand(command, () => true, COMMAND_PRIORITY_CRITICAL)
    ),
  ]

  return () => unregisters.forEach((unregister) => unregister())
}

/**
 * Stops every command that would add what the field's features do not allow - a text format, from the
 * toolbar or a shortcut such as Cmd+U, an alignment, or a command of a feature the field lacks, such as
 * a list - and lets one that removes a format run, so a document saved before the field lost a feature
 * can be cleaned up. Headings and quotes need no guard: only the block type menu sets them, and it
 * offers the field's own. Links are guarded by `LinkExtension`'s `validateUrl`.
 */
export const FeatureGuardExtension = defineExtension({
  name: "@mostrajs/cms/feature-guard",
  config: safeCast<FeatureGuardConfig>({ features: [], refusedCommands: [] }),
  register: registerFeatureGuard,
})
