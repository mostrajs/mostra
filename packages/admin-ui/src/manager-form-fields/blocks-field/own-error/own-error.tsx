import { clx, Text } from "@medusajs/ui"
import {
  type FieldValues,
  get,
  type UseFormReturn,
  useFormState,
} from "react-hook-form"
import { findOwnErrorMessage } from "../../utils/find-own-error-message"

type OwnErrorProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path whose own error is shown. */
  path: string
  /** Whether the path is a list, whose own error may be at its `root`. */
  isList?: boolean
  className?: string
}

/**
 * Shows the error a form path holds itself, or the one a list keeps at its root, and nothing for the
 * errors of the fields under it. It subscribes to that path alone, so its parent does not re-render on
 * each error.
 *
 * @param props - The form, the path, whether it is a list, and the error's classes.
 */
export const OwnError = <TValues extends FieldValues>({
  form,
  path,
  isList = false,
  className,
}: OwnErrorProps<TValues>) => {
  const { errors } = useFormState({
    control: form.control,
    name: path as never,
  })
  const error = get(errors, path)
  // In a block, `root` can only be a field of that name, which shows its own error.
  const rootError = isList ? error?.root : undefined
  const message = findOwnErrorMessage(error) ?? findOwnErrorMessage(rootError)

  return message ? (
    <Text
      size="small"
      leading="compact"
      className={clx("text-ui-fg-error", className)}
    >
      {message}
    </Text>
  ) : null
}
