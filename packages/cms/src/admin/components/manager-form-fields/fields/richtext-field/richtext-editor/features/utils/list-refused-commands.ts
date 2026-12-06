import type { AnyLexicalCommand } from "lexical"
import { findFeature } from "../../../../../../../../shared/rich-text/utils/find-feature"
import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import { EDITOR_FEATURES } from "../editor-features"

/**
 * Lists the commands the guard refuses in a field: those of every feature the field lacks.
 *
 * @param settings - The field's features.
 * @returns The commands.
 */
export const listRefusedCommands = (
  settings: RichTextSettings
): AnyLexicalCommand[] =>
  Object.values(EDITOR_FEATURES)
    .filter(({ key }) => findFeature(settings.features, key) === undefined)
    .flatMap(({ refusedCommands }) => refusedCommands ?? [])
