import type { PreparedRichTextEditor } from "../admin-shared/types/rich-text-editor"
import type { LinkPolicy } from "../../../shared/sanitize/types/link-policy"
/** What every field of a config falls back to where its own config is silent. */
export type FieldDefaults = {
  /** The config's `linkPolicy`, resolved over the default policy: what every `url` field falls back to. */
  linkPolicy: LinkPolicy
  /** The config's `editor`, prepared: what every `richtext` field without its own `editor` takes. */
  richTextEditor?: PreparedRichTextEditor
}
