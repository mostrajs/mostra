import type { RichTextSettings } from "../../../../shared/rich-text/types/settings"
import type { FieldOptionsHook } from "./options-hook"
import type { CustomFieldComponent, CustomFieldLoader } from "./custom-field"
import type { FieldRequired } from "../../../../shared/field/constants/field-required"
import type { MediaStore } from "../../../../shared/media/constants/media-store"

export type ManagerFormFieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "url"
  | "number"
  | "select"
  | "checkbox"
  | "chip-input"
  | "switch"
  | "date"
  | "media"
  | "combobox"
  | "custom"

export type SelectOption = {
  value: string
  name: string
}

export type SelectGroupOption = {
  groupName: string
  options: SelectOption[]
}

/** One field `ManagerFormField` renders, under the form path its caller gives. */
export type ManagerFormFieldConfig = {
  type: ManagerFormFieldType
  /** The field's name under the caller's form path, unique in its list. */
  name: string
  label: string
  placeholder?: string
  /**
   * The name of another field under the same form path whose value is the placeholder while this one is
   * empty; `placeholder` when that value is empty too.
   */
  placeholderFrom?: string
  /** With `text` and `textarea`: shows a character counter that warns past this length. */
  recommendedLength?: number
  description?: string
  tooltip?: string
  /**
   * When the field must be filled, which its label shows: nothing for `always`, "(Required to publish)"
   * for `publish`, "(Optional)" when left out. The form's schema decides whether a value is required.
   */
  required?: FieldRequired
  disabled?: boolean
  /** With `select`, and with `combobox` when no source is named: the options, or groups of them. */
  options?: SelectOption[] | SelectGroupOption[]
  /**
   * With `select` and `combobox`: `false` hides what empties the field, **Clear** under a select's options
   * and a combobox's clear button.
   */
  clearable?: boolean
  /** With `combobox`: the name of the source its options come from, shown when no hook is given. */
  optionsSource?: string
  /** With `combobox`: several values, as a list, shown as chips. */
  multiple?: boolean
  /** With `combobox` and `multiple`: the most values; no more are offered once it holds them. */
  maxItems?: number
  /** With `combobox`: the hook that gives its options; with a source named and no hook, it is disabled. */
  optionsHook?: FieldOptionsHook
  /** With `custom`: the component that draws the input; with neither it nor a loader, the field is disabled. */
  // A component typed for its own keys fits no narrower type, as its props are read where it is called.
  component?: CustomFieldComponent<any>
  /** With `custom`: the loader of the component, imported when the field is first shown. */
  loadComponent?: CustomFieldLoader
  /** With `custom`: the key the component reads the field under; the field's name when left out. */
  componentKey?: string
  /** With `custom`: the name of the component, shown when none is given and logged when it throws. */
  componentSource?: string
  /** With `number`. */
  min?: number
  max?: number
  step?: number
  /** With `media`: what the value names a record by, the MIME types, and how many files it holds. */
  media?: {
    store: MediaStore
    accept?: string[]
    multiple?: boolean
    /** With `multiple`, the most files the field holds. */
    max?: number
  }
  /** With `richtext`: the features its editor offers, each with its options. */
  richText?: RichTextSettings
}
