import type { RichTextEditor } from "@mostrajs/cms"
import { EDITOR_NAME } from "../shared/constants/editor-name"
import { DEFAULT_FEATURES } from "../shared/features/constants/default-features"
import { lexicalFormat } from "../shared/lexical-format"
import type { RichTextSettings } from "../shared/types/settings"
import { prepareRichTextFeatures } from "./features/prepare-rich-text-features"
import type { LexicalEditorOptions } from "./types/lexical-editor-options"

/**
 * The Lexical editor for the `editor` of the CMS's config, or of a `richtext` field. The package is in `plugins`
 * of `medusa-config.ts` too, so the Admin has the editor.
 *
 * @param options - The features of the editor. Every option can be left out.
 * @returns The editor, as the CMS reads it.
 *
 * @example
 * defineConfig({ editor: lexicalEditor() })
 */
export const lexicalEditor = (
  options: LexicalEditorOptions = {}
): RichTextEditor<RichTextSettings> => ({
  name: EDITOR_NAME,
  format: lexicalFormat,
  /**
   * Resolves the features of the config's editor or of a field.
   *
   * @param input - The settings of the config's editor, for a field.
   * @returns The features, each with its options.
   * @throws When a feature cannot be used.
   */
  prepareSettings({ rootSettings }) {
    const features = prepareRichTextFeatures(options.features, {
      defaultFeatures: DEFAULT_FEATURES,
      rootFeatures: rootSettings?.features ?? DEFAULT_FEATURES,
    })

    return { features }
  },
})
