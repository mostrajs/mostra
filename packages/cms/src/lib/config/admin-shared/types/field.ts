import type { z } from "@medusajs/framework/zod"
import type { MediaReference } from "../../../media-provider/admin-shared"
import type { LinkPolicy } from "../../../../shared/sanitize/types/link-policy"
import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../../shared/rich-text/types/feature"
import type { FieldType } from "../constants/field-type"
import type { ConfigValue } from "./config-value"
import type { ConfigText } from "./text"

/**
 * A Zod schema a field's value must pass, e.g. `z.string().min(3)`. It gets a value of the field's type
 * - a date as its ISO text - or `null` for an empty one, so it also says whether the field must be
 * filled: a schema that refuses `null` makes the field required, `.nullish()` lets it stay empty. An
 * empty value it refuses shows `Required`, unless the schema gives its own message, as
 * `z.string({ error: "Add a title" })`. It runs on the server only: on a save, and when the Admin asks to
 * validate a document.
 */
export type FieldValidation = z.ZodType

/**
 * How a field looks and behaves while it is edited. The Admin alone reads it: the server never checks a
 * value against it, so nothing here changes what a save accepts.
 */
export type FieldAdminConfig = {
  /** Help shown under the field's label. */
  description?: ConfigText
}

/**
 * A field's config. Its top-level keys decide what is saved: the server enforces the data rules -
 * `type`, `options`, `multiple`, `max`, `features`, `defaultValue` - and the Admin mirrors them. A
 * function - `serverValidation`, `serverPublishValidation`, `serverTransform` - runs on the server only,
 * and the schemas also say whether the field must be filled. Admin code is named, never written here -
 * `options: { hook }`. `admin` holds hints for the editor only.
 */
type FieldBase = {
  /** The field's label in the Admin. */
  label: ConfigText
  /**
   * The schema every save checks the field with, a draft's or a publish's. One that refuses `null`
   * makes the field required at every save, which a column the database requires needs; left out,
   * the field may stay empty. The Admin marks a required field and shows the schema's messages from the
   * validation it asks for while the editor types. A rule the Admin must act on - a limit it enforces
   * in the input - is a data rule instead, such as `max`.
   */
  serverValidation?: FieldValidation
  /**
   * The schema a publish checks the field with, beside `serverValidation`; a draft saves without it.
   * One that refuses `null` makes the field required to publish, e.g. `z.string()` on a slug.
   */
  serverPublishValidation?: FieldValidation
  admin?: FieldAdminConfig
  store?: FieldStoreConfig
}

/**
 * What a field does in the store API, as its `admin` holds what it does in the Admin: a collection's
 * field and a block's alike.
 */
export type FieldStoreConfig = {
  /**
   * Keeps the field out of every store answer: a client cannot select it with `fields`, and a block's
   * field is left out of its area. A field is public when left out.
   */
  hidden?: true
  /**
   * Makes the field a query parameter of the collection's store list. A collection's field only, a
   * public one: a boolean, matching its value, `?featured=true`, or a relationship of either kind, a
   * `select`, a `combobox` or a `text_list`, which takes one value or a list and matches a document that
   * holds any of them, `?tag_ids[]=tag_1&tag_ids[]=tag_2`.
   */
  filterable?: true
}

/** What a field whose new documents may start with a value adds to its config. */
type WithDefaultValue<TValue> = {
  /**
   * The value the field gets when a new document, or a new block, leaves it out. The server stores it,
   * whatever sent the document, and it must pass the field's own checks. An edit never applies it, and
   * a `.default()` of the model does not reach a listed field. A column that is not nullable needs it,
   * or a `serverValidation` that refuses `null`. A `boolean` needs neither, as its empty value is
   * `false`. A unique column takes none.
   */
  defaultValue?: TValue
}

/** A number, on a number column. */
type NumberField = FieldBase &
  WithDefaultValue<number> & { type: `${FieldType.NUMBER}` }

/** A switch, on a boolean column. */
type BooleanField = FieldBase &
  WithDefaultValue<boolean> & { type: `${FieldType.BOOLEAN}` }

/** A date and time, on such a column. Its default is an ISO text with an offset. */
type DateField = FieldBase &
  WithDefaultValue<string> & { type: `${FieldType.DATE}` }

/** A list of texts, on an array column. */
type TextListField = FieldBase &
  WithDefaultValue<string[]> & { type: `${FieldType.TEXT_LIST}` }

/** The editor's hints of a text field. */
export type TextFieldAdminConfig = FieldAdminConfig & {
  /**
   * Shows a character counter under the input, which warns past this number; a save is never refused
   * for it. A hard limit belongs in `serverValidation`. Unused when a component node draws the field.
   */
  recommendedLength?: number
  /**
   * Another `text` or `textarea` field of the same model whose current value the Admin shows as this
   * field's placeholder while this one is empty. A hint only: the empty value is what is saved. Unused
   * when a component node draws the field.
   */
  placeholderFrom?: string
}

/** A field of free text on a text column: `text` in one line, `textarea` in several. */
type TextField = FieldBase &
  WithDefaultValue<string> & {
    type: `${FieldType.TEXT}` | `${FieldType.TEXTAREA}`
    admin?: TextFieldAdminConfig
  }

/** One choice of a select field. */
export type FieldOption<TText = ConfigText> = {
  /** What is stored. */
  value: string
  /** What the Admin shows. */
  label: TText
}

/**
 * Options a hook of the host's Admin gives, registered under this name with `defineOptionsHook` from
 * `@mostrajs/cms/admin-extensions`. The server checks only that the value is a
 * text.
 */
export type OptionsHookSource = {
  hook: string
}

/** The editor's hints of a select or a combobox. */
export type OptionsFieldAdminConfig = FieldAdminConfig & {
  /**
   * Whether the editor can empty the field once it has a value: with **Clear** in a select's list, and
   * with a combobox's clear button. Left out, they can when the column is `.nullable()`. `true` needs such
   * a column. Unused with `multiple`, whose values are removed one by one, and when a component node draws
   * the field.
   */
  clearable?: boolean
}

/** A field that takes one of the few options its config lists, picked from a dropdown. */
type SelectField = FieldBase &
  WithDefaultValue<string> & {
    type: `${FieldType.SELECT}`
    options: FieldOption[]
    admin?: OptionsFieldAdminConfig
  }

/**
 * A field that takes its options searched as the editor types: the ones its config lists, or the ones a
 * hook gives, page by page. One value on a text column - or an enum one, for listed options - or several
 * on an array column with `multiple`.
 */
type ComboboxFieldBase = FieldBase & {
  type: `${FieldType.COMBOBOX}`
  options: FieldOption[] | OptionsHookSource
  admin?: OptionsFieldAdminConfig
  /** With `multiple`, the most values the field holds; the Admin offers no more once it holds them. */
  max?: number
}

/** A combobox of one value, whose default is one value. */
type SingleComboboxField = ComboboxFieldBase &
  WithDefaultValue<string> & { multiple?: false }

/** A combobox of several values, whose default is a list. */
type MultipleComboboxField = ComboboxFieldBase &
  WithDefaultValue<string[]> & {
    /** Several values, on an array column, in the order the editor chose them. */
    multiple: true
  }

/** Builds a field's value from the text of its `from` column; a slug's must pass the slug format. */
export type FieldTransform = (text: string) => string

/** The editor's hints of a slug field. */
export type SlugFieldAdminConfig = FieldAdminConfig & {
  /**
   * Shows the slug locked on the document page until the editor unlocks it, so a document's URL does
   * not change by mistake; `true` when left out. The server takes a changed slug either way.
   */
  lockOnEdit?: boolean
}

/**
 * A slug, which a save checks apart from the fields around it. It can be in a section of its own in the
 * form's side column, with `position: "side"`.
 */
type SlugField = FieldBase & {
  type: `${FieldType.SLUG}`
  /** The text column the slug is built from. */
  from: string
  /**
   * Builds the slug from the source, on the server only; `normalizeSlug` when left out, which the Admin
   * also runs to show the slug while the editor types.
   */
  serverTransform?: FieldTransform
  admin?: SlugFieldAdminConfig
}

/**
 * The editor's hints of a media field.
 */
export type MediaFieldAdminConfig = FieldAdminConfig & {
  /**
   * The MIME types the picker offers and takes, exact or `type/*`; JPG, PNG and WebP when left out. They
   * narrow the media provider's `mimeTypes`, which the server enforces on upload; the server does not
   * check them on a save, as a stored file need not carry its type.
   */
  mimeTypes?: string[]
}

/**
 * A file, or several, from the media provider: one on a text column, several on an array column with
 * `multiple`. A read returns each record in place of its value.
 */
type MediaField = FieldBase & {
  type: `${FieldType.MEDIA}`
  /** What the column holds for a record: its id or its URL. The provider must be able to read it back. */
  stores: `${MediaReference}`
  /** Several files, on an array column, in the array's order. */
  multiple?: boolean
  /** With `multiple`, the most files the field holds. */
  max?: number
  admin?: MediaFieldAdminConfig
}

/**
 * A link on a text column, checked against a link policy: the field's own `linkPolicy` over the config's,
 * over the default - `http`, `https`, `mailto`, `tel` and relative links.
 */
type UrlField = FieldBase &
  WithDefaultValue<string> & {
    type: `${FieldType.URL}`
    /** The links this field takes, each key replacing the config's `linkPolicy`. */
    linkPolicy?: Partial<LinkPolicy>
  }

/**
 * Formatted text on a text column, edited with a rich text editor: the column holds the editor's
 * document as JSON, and a read returns the document as an object. What it allows comes from its own
 * `features`, or the config's `richText.features`; its links follow the link feature's `linkPolicy`,
 * not the config's, which is the `url` fields'.
 */
type RichTextField = FieldBase & {
  type: `${FieldType.RICHTEXT}`
  /**
   * The features the field offers and a save accepts, written with the plugin's factories. A list replaces
   * the config's. A function runs once, when the CMS is first used. It gets `defaultFeatures`, the built-in
   * ones, and `rootFeatures`, the config's `richText.features`, e.g. `({ rootFeatures }) =>
   * [...rootFeatures.filter((feature) => feature.key !== "heading"), HeadingFeature({
   * enabledHeadingSizes: ["h2"] })]`. Of two features with one key, the last wins.
   */
  features?: ConfigValue<
    RichTextFeature[],
    {
      defaultFeatures: readonly ResolvedRichTextFeature[]
      rootFeatures: readonly ResolvedRichTextFeature[]
    }
  >
}

/**
 * A document of another registered collection, on a `belongsTo`'s foreign key: the field's key is the
 * key, e.g. `homepage_id` of a `homepage` relation. Every write checks that the id names a live document
 * of `relationTo`, a draft included.
 */
type RelationshipField = FieldBase & {
  type: `${FieldType.RELATIONSHIP}`
  /** The slug of the collection the relation's model is registered under. */
  relationTo: string
  /**
   * The hook of the host's Admin whose options draw the field as a combobox; left out, the Admin draws
   * a text input. The server checks the value as a relation either way.
   */
  options?: OptionsHookSource
}

/**
 * A field of a model's form: its type and label are always given, and nothing about it is read from the
 * model, which is only checked against it.
 */
export type FieldConfig =
  | NumberField
  | BooleanField
  | DateField
  | TextListField
  | TextField
  | SelectField
  | SingleComboboxField
  | MultipleComboboxField
  | SlugField
  | MediaField
  | UrlField
  | RichTextField
  | RelationshipField
