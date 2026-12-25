import type { ComponentType } from "react"
import type { ManagerFormInputProps } from "@mostrajs/admin-ui"
import type { RichTextFormat } from "../../lib/config/admin-shared"

/** What a rich text editor's package registers in the Admin, under the name the config's editor has. */
export type RichTextEditorRegistration = {
  /** The functions the editor gives the config too, so the Admin checks a document as the server does. */
  format: RichTextFormat
  /**
   * Imports the editor when a form first shows a field of it. It resolves to a module with the input as its
   * default export, which gets the editor's settings in `config.settings`.
   */
  load: () => Promise<{ default: ComponentType<ManagerFormInputProps> }>
}
