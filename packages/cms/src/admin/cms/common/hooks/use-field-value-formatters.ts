import { useDate } from "@medusajs/dashboard/hooks"
import { useMemo } from "react"
import { useAdminTranslation } from "../../../hooks/use-admin-translation"
import type { FieldValueFormatters } from "../field/utils/format-field-value"

/**
 * Gives `formatFieldValue` the editor's language: a date in full, as the dashboard writes it, and a
 * boolean as yes or no.
 *
 * @returns The formatters, rebuilt when the language changes.
 */
export const useFieldValueFormatters = (): FieldValueFormatters => {
  const { t } = useAdminTranslation()
  const { getFullDate } = useDate()

  return useMemo(
    () => ({
      date: (value) => getFullDate({ date: value }),
      boolean: (value) =>
        value ? t("documents.values.yes") : t("documents.values.no"),
    }),
    [t, getFullDate]
  )
}
