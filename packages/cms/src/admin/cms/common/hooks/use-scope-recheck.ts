import { useEffect } from "react"
import type { UseFormReturn } from "react-hook-form"
import { findOptionalScope } from "../../../../lib/document/validation-scope/find-optional-scope"
import type { ValidationScope } from "../../../../lib/layout/types/validation-scope"
import type { DocumentFormValues } from "../types/document-form"

/** The errors the live checks and a refused save set by hand, which the form's own schema cannot check. */
const HAND_SET_ERRORS = ["server", "taken"]

/**
 * Checks the errors of an optional validation scope again when a field of it changes. A required field of the
 * scope is an error only while something in the scope is filled. The form itself checks nothing but the
 * changed field. So the error would stay once the editor emptied the scope. Only a field that shows an error
 * is checked, so a change brings no new one.
 *
 * @param form - The document's form.
 * @param optionalScopes - The scopes a save takes empty or complete.
 */
export const useScopeRecheck = (
  form: UseFormReturn<DocumentFormValues>,
  optionalScopes: ValidationScope[]
) => {
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          const changed = name?.split(".")[1]
          const scope = findOptionalScope(
            optionalScopes,
            changed === undefined ? [] : [changed]
          )
          const paths = (scope?.names ?? [])
            .filter((other) => other !== changed)
            .map((other) => `document.${other}` as const)
            .filter((path) => {
              const { error } = form.getFieldState(path)

              return error && !HAND_SET_ERRORS.includes(String(error.type))
            })

          if (paths.length) {
            void form.trigger(paths)
          }
        },
      }),
    [form, optionalScopes]
  )
}
