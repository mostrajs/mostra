import { get, useFormState } from "react-hook-form"
import { HostComponent } from "../../host-component"
import type { ManagerFormInputProps } from "../../types/input-props"
import { buildComponentProps } from "../../utils/build-component-props"
import { findFieldErrorMessage } from "../../utils/find-field-error-message"
import { UnavailableCustomField } from "./unavailable-custom-field"

/**
 * The input of a `custom` field: the component its config gives, or the one its loader imports when the
 * field is first shown. The component gets the field under its key, which is the field's name unless a layout
 * node maps another. It reads the field's value, handlers, config and error, and what ties its input to the
 * label, the hint and the error. When it cannot be drawn, the field is disabled, shows what it holds and says
 * why.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
export const CustomField = ({
  config,
  field,
  ...controlAttributes
}: ManagerFormInputProps) => {
  // Watches this field's error only, so a change elsewhere in the form does not render the component.
  const { errors } = useFormState({ name: field.name })
  const componentProps = buildComponentProps([
    {
      key: config.componentKey ?? config.name,
      config,
      field,
      error: findFieldErrorMessage(get(errors, field.name)),
      controlAttributes,
    },
  ])

  return (
    <HostComponent
      component={config.component}
      loadComponent={config.loadComponent}
      componentName={config.componentName}
      componentProps={componentProps}
      renderUnavailable={(message) => (
        <UnavailableCustomField
          {...controlAttributes}
          field={field}
          message={message}
        />
      )}
    />
  )
}
