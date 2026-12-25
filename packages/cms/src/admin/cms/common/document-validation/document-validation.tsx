import { useEffect, useMemo, useRef, useState } from "react"
import { useWatch } from "react-hook-form"
import { useDocumentErrors } from "../../../hooks/api/documents/documents"
import { useDocumentForm } from "../document-form-provider"
import { isEmptyValue } from "../field/utils/is-empty-value"
import { pickUploadedMedia } from "./utils/pick-uploaded-media"

/** How long the editor pauses before the document is checked, in milliseconds. */
const CHECK_DELAY = 400

/**
 * Asks the server to check the document's own fields once the editor pauses, and shows its errors on
 * their fields.
 *
 * Renders nothing. It is a component rather than a hook so that its watch re-renders it alone: in the
 * form itself, every keystroke would re-render the whole form. Only a field the editor has filled shows a
 * server error: a missing value is the form's own check at save, and a taken unique value is the
 * taken-value check's, which offers a free one. The areas are neither sent nor watched: the form's schema
 * checks their blocks as the editor types, and the save checks them on the server, so the check stays the
 * size of the document's own fields and typing in a block does not start it.
 *
 * An edit checks the fields of the validation scopes the editor changed, as a save does, and asks nothing
 * while none changed. A change undone takes its errors away. The create form checks every field.
 *
 * A check that fails takes the errors of the one before away and shows none, so they do not stop the save,
 * which checks the document on the server anyway.
 *
 * It sits inside the form's `DocumentFormProvider`, which hands it the form, the collection, the edited
 * document's id, and where the errors it shows are reported.
 */
export const DocumentValidation = () => {
  const {
    form,
    collection,
    documentId,
    pickCheckedFields,
    onServerErrorsChange,
  } = useDocumentForm()
  const names = useMemo(
    () => collection.fields.map(({ name }) => name),
    [collection.fields]
  )
  // A field the form does not hold, as the create modal leaves some out, is undefined and not sent.
  const watchedValues = useWatch({
    control: form.control,
    name: names.map((name) => `document.${name}` as const),
    exact: true,
  })
  const [checkedValues, setCheckedValues] = useState<Record<string, unknown>>()
  // The fields this component marked, so the next answer can clear the ones that pass now.
  const markedRef = useRef<string[]>([])

  useEffect(() => {
    const timeout = setTimeout(() => {
      const fieldValues = Object.fromEntries(
        names.map((name, index) => [name, watchedValues[index]])
      )
      const picked = pickCheckedFields
        ? pickCheckedFields(fieldValues)
        : fieldValues

      setCheckedValues(
        picked &&
          Object.fromEntries(
            Object.entries(picked).map(([name, value]) => [
              name,
              pickUploadedMedia(value),
            ])
          )
      )
    }, CHECK_DELAY)

    return () => clearTimeout(timeout)
  }, [names, watchedValues, pickCheckedFields])

  const { data, isError } = useDocumentErrors(
    collection.slug,
    checkedValues,
    documentId
  )

  useEffect(() => {
    // The answer is on its way.
    if (checkedValues && !data && !isError) {
      return
    }

    const shown = (checkedValues && data ? data.errors : []).filter(
      ({ path }) =>
        path &&
        !collection.uniqueColumns.includes(path) &&
        !isEmptyValue(checkedValues![path])
    )

    for (const path of markedRef.current) {
      const name = `document.${path}` as const

      if (form.getFieldState(name).error?.type === "server") {
        form.clearErrors(name)
      }
    }

    for (const { path, message } of shown) {
      form.setError(`document.${path}`, { type: "server", message })
    }

    markedRef.current = shown.map(({ path }) => path)
    onServerErrorsChange(shown)
  }, [
    data,
    isError,
    checkedValues,
    collection.uniqueColumns,
    form,
    onServerErrorsChange,
  ])

  return null
}
