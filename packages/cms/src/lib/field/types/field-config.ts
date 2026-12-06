import type { FieldConfig } from "../../config/types/field"
/** A field's config that takes one of its options: a select or a combobox. */
export type OptionsFieldConfig = Extract<
  FieldConfig,
  { type: "select" | "combobox" }
>

/** A `media` field's config. */
export type MediaFieldConfig = Extract<FieldConfig, { type: "media" }>

/** A field's config that may hold several values: a media field or a combobox. */
export type MultipleValuesFieldConfig = Extract<
  FieldConfig,
  { type: "media" | "combobox" }
>
