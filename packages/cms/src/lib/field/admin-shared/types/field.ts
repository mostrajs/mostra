import type {
  FieldOption,
  FieldStoreConfig,
  OptionsHookSource,
  ClientText,
  RichTextFormat,
} from "../../../config/admin-shared"
import type { MediaReference } from "../../../media-provider/admin-shared"
import type { FieldRequired } from "../../../../shared/field/constants/field-required"
import type { LinkPolicy } from "../../../../shared/sanitize/types/link-policy"
import type { FieldType } from "../../../config/admin-shared"
import type { TransformSource } from "../constants/transform-source"

/** The kind of a field the Admin reads: its config's type, with `TEXTAREA` read as `TEXT` and `multiline`. */
export type FieldKind = Exclude<FieldType, FieldType.TEXTAREA>

/**
 * A field as the Admin reads it. The registry holds its texts as `ClientText`; a screen reads them as
 * strings, once the Admin translated them, which is the default.
 */
export type Field<TText = string> = {
  name: string
  kind: FieldKind
  label: TText
  /** What the field does in the store API, as its config's `store` says. */
  store?: FieldStoreConfig
  description?: TText
  /**
   * When the field must be filled, as its schemas say: `always` at every save, `publish` at a publish;
   * left out when it may stay empty.
   */
  required?: FieldRequired
  searchable: boolean
  /**
   * Whether an editor may translate it: its column is marked `.translatable()`, and in the Admin's
   * projection Medusa's translation settings of its model list it too.
   */
  translatable: boolean
  /** Whether its column takes `null`, so a save may leave the field empty when its schemas allow it. */
  nullable: boolean
  /** The config's `defaultValue`, which a new document or a new block gets when it leaves the field out. */
  defaultValue?: string | number | boolean | string[]
  /** Whether a text field takes several lines: true for a `textarea` field. */
  multiline: boolean
  /** The length past which a text field's counter warns. */
  recommendedLength?: number
  /** The text field whose value a text field shows as its placeholder while it is empty. */
  placeholderFrom?: string
  /**
   * A select's or a combobox's options, as its config lists them, or, for a combobox or a relationship,
   * the hook of the host's Admin that gives them.
   */
  options?: FieldOption<TText>[] | OptionsHookSource
  /** Whether the editor can empty a select or a combobox once it has a value. */
  clearable?: boolean
  /** The source column of a slug. */
  from?: string
  /** The collection whose documents a relationship's ids name. */
  relationTo?: string
  /** How a slug is built from its source. */
  transformSource?: TransformSource
  /** Whether the document page shows a slug locked until the editor unlocks it. */
  lockOnEdit?: boolean
  /** What a media field's column holds for a record: its id or its URL. */
  stores?: MediaReference
  /** The MIME types a media field's picker offers and takes, exact or `type/*`. */
  mimeTypes?: string[]
  /**
   * Whether a media field or a combobox holds several values, on an array column, or a relationship the
   * ids of several documents, on a `manyToMany`.
   */
  multiple?: boolean
  /** The most values a `multiple` media field or combobox holds; no limit when left out. */
  max?: number
  /** The links a `url` field takes, its own `linkPolicy` resolved over the config's. */
  linkPolicy?: LinkPolicy
  /** The name of a `richtext` field's editor, its own or the config's, which the Admin finds it under. */
  editor?: string
  /** What the editor's options resolve to, as plain JSON that only the editor reads. */
  editorSettings?: unknown
  /**
   * The functions of a `richtext` field's editor. The registry has them, and the Admin puts back the ones
   * registered under `editor`, as JSON drops them. Left out in the Admin when it does not have the editor.
   */
  format?: RichTextFormat
}

/** A field of the registry, its texts prepared: strings or translations for the Admin. */
export type RegistryField = Field<ClientText>

/**
 * A field as code that reads none of its texts takes it, so the registry's fields and the Admin's, whose
 * texts are strings, both fit.
 */
export type AnyField = Field<unknown>
