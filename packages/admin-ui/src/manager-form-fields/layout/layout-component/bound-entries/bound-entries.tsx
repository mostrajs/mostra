import { type ReactNode, useId } from "react"
import {
  type FieldPath,
  type FieldValues,
  get,
  type UseFormReturn,
  useController,
  useFormState,
} from "react-hook-form"
import { findFieldErrorMessage } from "../../utils/find-field-error-message"
import type { ComponentFieldBinding } from "../../utils/build-component-props"
import type { LayoutComponentEntry } from "./types/layout-component-entry"

type BoundEntriesProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the entries sit under; each entry's own name follows it. */
  basePath: string
  entries: LayoutComponentEntry[]
  /** The entries bound so far, in order. */
  boundEntries: ComponentFieldBinding[]
  /** Renders once every entry is bound. */
  render: (boundEntries: ComponentFieldBinding[]) => ReactNode
}

/**
 * Binds the next entry to the form and hands the rest on, so each entry's `useController` runs in a
 * component of its own rather than in a loop; renders `render` once every entry is bound.
 *
 * @param props - The form, the path, the entries, those bound so far, and what to render at the end.
 */
export const BoundEntries = <TValues extends FieldValues>({
  form,
  basePath,
  entries,
  boundEntries,
  render,
}: BoundEntriesProps<TValues>) =>
  boundEntries.length === entries.length ? (
    <>{render(boundEntries)}</>
  ) : (
    <BindNextEntry
      form={form}
      basePath={basePath}
      entries={entries}
      boundEntries={boundEntries}
      render={render}
    />
  )

/**
 * Binds one entry, the first not bound yet, with `useController`, then hands the rest on.
 *
 * @param props - The form, the path, the entries, those bound so far, and what to render at the end.
 */
const BindNextEntry = <TValues extends FieldValues>({
  form,
  basePath,
  entries,
  boundEntries,
  render,
}: BoundEntriesProps<TValues>) => {
  const entry = entries[boundEntries.length]
  const id = useId()
  // The path is built from the entry's name at runtime, so its type is only a form path.
  const name = `${basePath}.${entry.config.name}` as FieldPath<TValues>
  const { field } = useController({ control: form.control, name })
  // `useController` does not re-render when an error is set on an item of a list, and this hook does.
  const { errors } = useFormState({ control: form.control, name })
  const error = get(errors, name)

  return (
    <BoundEntries
      form={form}
      basePath={basePath}
      entries={entries}
      boundEntries={[
        ...boundEntries,
        {
          ...entry,
          field,
          error: findFieldErrorMessage(error),
          controlAttributes: { id, "aria-invalid": Boolean(error) },
        },
      ]}
      render={render}
    />
  )
}
