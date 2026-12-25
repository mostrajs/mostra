import { HorizontalRuleExtension } from "@lexical/extension"
import { HistoryExtension } from "@lexical/history"
import { LinkExtension } from "@lexical/link"
import { ListExtension } from "@lexical/list"
import { RichTextExtension } from "@lexical/rich-text"
import { configExtension, defineExtension } from "lexical"
import type { RichTextSettings } from "../../../../../../../shared/rich-text/types/settings"
import { HISTORY_MAX_DEPTH } from "../constants/history"
import { buildEditorTheme } from "../features/utils/build-editor-theme"
import { listFeatureExtensions } from "../features/utils/list-feature-extensions"
import { listFeatureNodes } from "../features/utils/list-feature-nodes"
import { listRefusedCommands } from "../features/utils/list-refused-commands"
import { throwEditorError } from "../utils/throw-editor-error"
import { FeatureGuardExtension } from "./feature-guard-extension"

/** What a field's editor is built from. */
export type FieldEditorInput = {
  /** The field's name, the editor's namespace. */
  name: string
  /** The field's stored document as JSON, or nothing for an empty field. */
  initialState?: string
  /** Whether the field is disabled when it mounts; `EditablePlugin` follows a later change. */
  disabled?: boolean
  settings: RichTextSettings
}

/**
 * Builds the root extension of a field's editor. Its core loads any stored document, whatever the
 * field allows: rich text, a history of at most 100 steps, the list, horizontal rule and link
 * extensions, with no URL allowed, and the nodes and theme of every registered feature. The guard refuses what the field
 * lacks. Then come the extensions of the field's features, whose configs Lexical merges into the
 * core's, so the link feature's `validateUrl` takes the place of the core's.
 *
 * @param input - The field's name, its stored document, whether it is disabled, and its settings.
 * @returns The extension, to build one editor from.
 */
export const buildFieldEditorExtension = ({
  name,
  initialState,
  disabled,
  settings,
}: FieldEditorInput) =>
  defineExtension({
    name: "@mostrajs/cms/field-editor",
    namespace: name,
    nodes: listFeatureNodes(),
    theme: buildEditorTheme(),
    editable: !disabled,
    $initialEditorState: initialState,
    onError: throwEditorError,
    dependencies: [
      RichTextExtension,
      configExtension(HistoryExtension, { maxDepth: HISTORY_MAX_DEPTH }),
      ListExtension,
      HorizontalRuleExtension,
      configExtension(LinkExtension, { validateUrl: () => false }),
      configExtension(FeatureGuardExtension, {
        features: settings.features,
        refusedCommands: listRefusedCommands(settings),
      }),
      ...listFeatureExtensions(settings),
    ],
  })
