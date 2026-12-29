import { Form } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import type { ComponentType } from "react"
import { useFormLock } from "../hooks/use-form-lock"
import { useManagerFormFieldsTranslation } from "../hooks/use-manager-form-fields-translation"
import {
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
  useWatch,
} from "react-hook-form"
import {
  CheckboxField,
  ChipInputField,
  ComboboxField,
  CustomField,
  DateField,
  type ManagerFormInputProps,
  MediaField,
  NumberField,
  SelectField,
  SwitchField,
  TextareaField,
  TextField,
  UnavailableField,
  UrlField,
} from "../fields"
import { useFieldInputs } from "../field-inputs-provider"
import { FieldErrorMessage } from "./field-error-message"
import { LengthCounter } from "./length-counter"
import type { ManagerFormFieldConfig } from "../types/field-config"
import { ManagerFormFieldType } from "../../shared/field/constants/manager-form-field-type"
import { findFieldInput } from "./utils/find-field-input"

export type ManagerFormFieldProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the field sits under; the field's own name follows it. */
  basePath: string
  config: ManagerFormFieldConfig
}

/** The input of each built-in field type, one file each in `fields/`. */
const FIELD_INPUTS: Record<
  ManagerFormFieldType,
  ComponentType<ManagerFormInputProps>
> = {
  [ManagerFormFieldType.TEXT]: TextField,
  [ManagerFormFieldType.TEXTAREA]: TextareaField,
  [ManagerFormFieldType.URL]: UrlField,
  [ManagerFormFieldType.NUMBER]: NumberField,
  [ManagerFormFieldType.SELECT]: SelectField,
  [ManagerFormFieldType.COMBOBOX]: ComboboxField,
  [ManagerFormFieldType.CUSTOM]: CustomField,
  [ManagerFormFieldType.CHIP_INPUT]: ChipInputField,
  [ManagerFormFieldType.DATE]: DateField,
  [ManagerFormFieldType.MEDIA]: MediaField,
  [ManagerFormFieldType.CHECKBOX]: CheckboxField,
  [ManagerFormFieldType.SWITCH]: SwitchField,
}

/** The types whose control sits beside its label rather than under it. */
const TOGGLE_TYPES: ManagerFormFieldConfig["type"][] = [
  ManagerFormFieldType.CHECKBOX,
  ManagerFormFieldType.SWITCH,
]

/**
 * Renders one field of a form through the dashboard's `Form` parts, so it looks like any `Form.Field`
 * beside it: its label, "(Optional)" unless it is required and "(Required to publish)" when a publish
 * needs it, its input, its description under the input, and its error. With the description under the
 * input, the inputs of a row of fields start at one height whether or not each field has a description.
 * A checkbox and a switch sit beside their label and its description, and show neither mark, as they
 * always hold a value.
 * The input comes from the field's type: a built-in one, each in its own file in `fields/`, or one the form
 * adds through `FieldInputsProvider`. With no input for the type, a message shows in its place.
 *
 * Its value lives at `<name>.<field name>`. It sits inside the dashboard's `Form` or a route modal's
 * `Form`, which give the parts the form. The form's schema validates it; `required` only sets the label.
 * A media field also sits inside the form's `MediaFieldsProvider`, which says where its files come from.
 *
 * With `placeholderFrom`, the value of that sibling field is the placeholder while it is not empty; with
 * `recommendedLength`, a counter under the input shows the value's length against it. A `custom` input
 * draws its own input, so it takes neither.
 *
 * The input is disabled while the form is locked, through `FormLockContext`. The form keeps its value.
 *
 * @param props - The form, the path the field sits under, and the field.
 */
export const ManagerFormField = <TValues extends FieldValues>({
  form,
  basePath,
  config: fieldConfig,
}: ManagerFormFieldProps<TValues>) => {
  const { t } = useManagerFormFieldsTranslation()
  const isLocked = useFormLock()
  const addedInputs = useFieldInputs()
  const FieldInput =
    findFieldInput(fieldConfig.type, FIELD_INPUTS, addedInputs) ??
    UnavailableField
  const ownsInput = fieldConfig.type !== ManagerFormFieldType.CUSTOM
  const placeholderSource = useWatch({
    control: form.control,
    // The path is built from the field's name at runtime, so its type is only a form path.
    name: `${basePath}.${fieldConfig.placeholderFrom}` as FieldPath<TValues>,
    disabled: !ownsInput || !fieldConfig.placeholderFrom,
  })
  const config = {
    ...fieldConfig,
    ...(typeof placeholderSource === "string" &&
      placeholderSource && { placeholder: placeholderSource }),
    disabled: fieldConfig.disabled || isLocked,
  }

  return (
    <Form.Field
      control={form.control}
      // The path is built from the field's name at runtime, so its type is only a form path.
      name={`${basePath}.${config.name}` as FieldPath<TValues>}
      render={({ field }) =>
        TOGGLE_TYPES.includes(config.type) ? (
          <Form.Item>
            <div className="flex items-start gap-x-3">
              <Form.Control>
                <FieldInput config={config} field={field} />
              </Form.Control>
              <div className="flex flex-col gap-y-1">
                <Form.Label tooltip={config.tooltip}>{config.label}</Form.Label>
                {config.description && (
                  <Form.Hint>{config.description}</Form.Hint>
                )}
              </div>
            </div>
            <FieldErrorMessage name={field.name} />
          </Form.Item>
        ) : (
          <Form.Item>
            <Form.Label
              tooltip={config.tooltip}
              // The toolkit's own mark, from its translations, in the slot of the dashboard's
              // "(Optional)"; a field required at every save has none.
              icon={
                config.required !== "always" && (
                  <Text
                    size="small"
                    leading="compact"
                    className="text-ui-fg-muted"
                  >
                    {t(
                      config.required === "publish"
                        ? "requiredToPublish"
                        : "optional"
                    )}
                  </Text>
                )
              }
            >
              {config.label}
            </Form.Label>
            <Form.Control>
              <FieldInput config={config} field={field} />
            </Form.Control>
            {config.description && <Form.Hint>{config.description}</Form.Hint>}
            {ownsInput && config.recommendedLength && (
              <LengthCounter
                value={field.value}
                recommendedLength={config.recommendedLength}
              />
            )}
            <FieldErrorMessage name={field.name} />
          </Form.Item>
        )
      }
    />
  )
}
