import type { FieldConfig, FieldType } from "../../config"

/** A field's config that takes one of its options: a select or a combobox. */
export type OptionsFieldConfig = Extract<
  FieldConfig,
  { type: `${FieldType.SELECT | FieldType.COMBOBOX}` }
>

/** A `media` field's config. */
export type MediaFieldConfig = Extract<
  FieldConfig,
  { type: `${FieldType.MEDIA}` }
>

/** A field's config that may hold several values: a media field or a combobox. */
export type MultipleValuesFieldConfig = Extract<
  FieldConfig,
  { type: `${FieldType.MEDIA | FieldType.COMBOBOX}` }
>
