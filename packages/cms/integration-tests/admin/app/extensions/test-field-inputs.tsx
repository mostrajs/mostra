import type { FieldComponentProps } from "@mostrajs/cms/admin-extensions"
import { Input, Text } from "@medusajs/ui"
import { formatInputText } from "./utils/format-input-text"
import { parseInputText } from "./utils/parse-input-text"

/**
 * A host's component for the browser tests. It draws an input for each of its fields, a list as its items
 * joined with commas, and under it the error the form gives. The error starts with the field's key, which
 * tells it from an error the form draws itself.
 *
 * @param props - The fields' values, handlers, configs, errors and input props.
 */
export const TestFieldInputs = ({
  values,
  onChange,
  onBlur,
  fieldConfigs,
  errors,
  inputProps,
  disabled,
}: FieldComponentProps) => (
  <div className="flex flex-col gap-y-4">
    {Object.keys(fieldConfigs).map((key) => (
      <div key={key} className="flex flex-col gap-y-2">
        <Input
          {...inputProps[key]}
          aria-label={`Input of ${key}`}
          value={formatInputText(values[key])}
          onChange={(event) =>
            onChange(key, parseInputText(event.target.value, values[key]))
          }
          onBlur={() => onBlur(key)}
          disabled={disabled}
        />
        {errors[key] && (
          <Text size="small" leading="compact" className="text-ui-fg-error">
            {`${key}: ${errors[key]}`}
          </Text>
        )}
      </div>
    ))}
  </div>
)
