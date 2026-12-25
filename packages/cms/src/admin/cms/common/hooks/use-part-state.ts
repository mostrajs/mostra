import { useMemo } from "react"
import { useWatch } from "react-hook-form"
import type { LayoutPartStateHook } from "../../../components/manager-form-fields"
import { useDocumentForm } from "../document-form-provider"
import { describeScope } from "../layout/utils/describe-scope"
import { findPartScope } from "../layout/utils/find-part-scope"

/**
 * Describes a tab, a collapsible or a group of a document's form for the toolkit, when it is an optional
 * validation scope of its own. Its component renders again only when the description changes. A create
 * is checked whole, so the create form describes none.
 *
 * @param part - The part.
 * @returns The fields it needs and whether it is incomplete, or `undefined` for any other part.
 */
export const usePartState: LayoutPartStateHook = (part) => {
  const { form, collection, optionalScopes } = useDocumentForm()
  const scope = useMemo(
    () => findPartScope(optionalScopes, part),
    [optionalScopes, part]
  )

  return useWatch({
    control: form.control,
    name: "document",
    disabled: !scope,
    compute: (formValues) =>
      scope && describeScope(collection, scope, formValues),
  })
}
