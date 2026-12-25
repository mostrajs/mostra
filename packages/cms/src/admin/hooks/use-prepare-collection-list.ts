import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { prepareRichTextFields } from "../utils/prepare-rich-text-fields"
import { translateCollectionList } from "../utils/translate-collection-list"
import type { AdminCollectionsResponse } from "./api/collections/collections"

/**
 * Gives a `select` that prepares the collection list for a screen: its texts translated in the Admin's
 * language, and its `richtext` fields with the format of their editor. The `select` is a new one when the
 * language changes, so a query selects again. The cache keeps the server's answer.
 *
 * @returns The `select`.
 */
export const usePrepareCollectionList = () => {
  const { t } = useTranslation()

  return useCallback(
    (response: AdminCollectionsResponse) => {
      const translatedList = translateCollectionList(response, (key, options) =>
        t(key, options)
      )

      return prepareRichTextFields(translatedList)
    },
    [t]
  )
}
