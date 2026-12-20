import type {
  ManagerFormFieldConfig,
  ManagerFormFieldType,
} from "../../../../components/manager-form-fields"
import { getOptionsHook } from "../../../../../admin-extensions/registry"
import { isOptionsHookSource } from "../../../../../lib/field/utils/is-options-hook-source"
import type { Field, FieldKind } from "../../../../../lib/field/types/field"

/** The `ManagerFormField` type of each kind. */
const FIELD_TYPES: Record<FieldKind, ManagerFormFieldType> = {
  text: "text",
  slug: "text",
  number: "number",
  boolean: "switch",
  date: "date",
  select: "select",
  combobox: "combobox",
  text_list: "chip-input",
  media: "media",
  url: "url",
  richtext: "richtext",
  relationship: "text",
}

/**
 * Tells whether a field holds several values its input chooses: a `multiple` combobox, or a relationship
 * on a `manyToMany`.
 *
 * @param field - The field.
 * @returns Whether its input takes several values.
 */
const isMultipleChoice = (field: Field): boolean =>
  (field.kind === "combobox" || field.kind === "relationship") &&
  field.multiple === true

/**
 * Describes the input of a field that no hook draws: the type of its kind, and for a relationship of
 * several ids the chip input of a `text_list`.
 *
 * @param field - The field.
 * @returns The input's type.
 */
const describeInputType = (field: Field): ManagerFormFieldType =>
  field.kind === "relationship" && field.multiple
    ? "chip-input"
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
  const common = {
    name: field.name,
    label: field.label,
    description: field.description,
    required: field.required,
    options: listedOptions?.map(({ value, label }) => ({ value, name: label })),
    clearable: field.clearable,
    ...(isMultipleChoice(field) && { multiple: true, maxItems: field.max }),
  }

  return {
    ...common,
    type:
      field.input === "textarea"
        ? "textarea"
        : hookSource
          ? "combobox"
          : describeInputType(field),
    placeholderFrom: field.placeholderFrom,
    recommendedLength: field.recommendedLength,
    ...(hookSource && {
      optionsSource: hookSource.hook,
      optionsHook: getOptionsHook(hookSource.hook),
    }),
    media:
      field.kind === "media"
        ? {
            store: field.stores!,
            accept: field.mimeTypes,
            multiple: field.multiple,
            max: field.max,
          }
        : undefined,
    richText:
      field.kind === "richtext" ? { features: field.features! } : undefined,
  }
}
