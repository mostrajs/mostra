import type { ManagerFormFieldConfig } from "@mostrajs/admin-ui"
import { ManagerFormFieldType } from "@mostrajs/admin-ui/shared"
import { findOptionsHook } from "../../../../../admin-extensions/registry"
import {
  isOptionsHookSource,
  type Field,
  type FieldKind,
} from "../../../../../lib/field/admin-shared"
import { FieldType } from "../../../../../lib/config/admin-shared"
import type { RichTextInputSettings } from "../../rich-text-input/types/rich-text-input-settings"

/**
 * The `ManagerFormField` type of each kind. Rich text has no built-in input: `DocumentFormProvider` adds one
 * under the kind's own name.
 */
const FIELD_TYPES: Record<FieldKind, ManagerFormFieldConfig["type"]> = {
  [FieldType.TEXT]: ManagerFormFieldType.TEXT,
  [FieldType.SLUG]: ManagerFormFieldType.TEXT,
  [FieldType.NUMBER]: ManagerFormFieldType.NUMBER,
  [FieldType.BOOLEAN]: ManagerFormFieldType.SWITCH,
  [FieldType.DATE]: ManagerFormFieldType.DATE,
  [FieldType.SELECT]: ManagerFormFieldType.SELECT,
  [FieldType.COMBOBOX]: ManagerFormFieldType.COMBOBOX,
  [FieldType.TEXT_LIST]: ManagerFormFieldType.CHIP_INPUT,
  [FieldType.MEDIA]: ManagerFormFieldType.MEDIA,
  [FieldType.URL]: ManagerFormFieldType.URL,
  [FieldType.RICHTEXT]: FieldType.RICHTEXT,
  [FieldType.RELATIONSHIP]: ManagerFormFieldType.TEXT,
}

/**
 * Tells whether a field holds several values its input chooses: a `multiple` combobox, or a relationship
 * on a `manyToMany`.
 *
 * @param field - The field.
 * @returns Whether its input takes several values.
 */
const isMultipleChoice = (field: Field): boolean =>
  (field.kind === FieldType.COMBOBOX ||
    field.kind === FieldType.RELATIONSHIP) &&
  field.multiple === true

/**
 * Describes the input of a field that no hook draws: the type of its kind, and for a relationship of
 * several ids the chip input of a `text_list`.
 *
 * @param field - The field.
 * @returns The input's type.
 */
const describeInputType = (field: Field): ManagerFormFieldConfig["type"] =>
  field.kind === FieldType.RELATIONSHIP && field.multiple
    ? ManagerFormFieldType.CHIP_INPUT
    : FIELD_TYPES[field.kind]

/**
 * Describes a field for `ManagerFormField`. A combobox whose options a hook gives carries the hook the
 * host registered under its name, or none when nothing is registered; a relationship with a hook is
 * such a combobox, and one without is a text input of the id, or a chip input of the ids on a
 * `manyToMany`. A component node describes each of its fields with it.
 *
 * @param field - The field, as the collection or block type lists it.
 * @returns The field's description.
 */
export const buildFieldConfig = (field: Field): ManagerFormFieldConfig => {
  const { options } = field
  const hookSource = isOptionsHookSource(options) ? options : undefined
  const listedOptions = isOptionsHookSource(options) ? undefined : options
  const sharedConfig = {
    name: field.name,
    label: field.label,
    description: field.description,
    required: field.required,
    options: listedOptions,
    clearable: field.clearable,
    ...(isMultipleChoice(field) && { multiple: true, maxItems: field.max }),
  }

  return {
    ...sharedConfig,
    type: field.multiline
      ? ManagerFormFieldType.TEXTAREA
      : hookSource
        ? ManagerFormFieldType.COMBOBOX
        : describeInputType(field),
    placeholderFrom: field.placeholderFrom,
    recommendedLength: field.recommendedLength,
    ...(hookSource && {
      optionsHookName: hookSource.hook,
      optionsHook: findOptionsHook(hookSource.hook),
    }),
    media:
      field.kind === FieldType.MEDIA
        ? {
            reference: field.stores!,
            accept: field.mimeTypes,
            multiple: field.multiple,
            max: field.max,
          }
        : undefined,
    settings:
      field.kind === FieldType.RICHTEXT
        ? ({
            editor: field.editor!,
            editorSettings: field.editorSettings,
          } satisfies RichTextInputSettings)
        : undefined,
  }
}
