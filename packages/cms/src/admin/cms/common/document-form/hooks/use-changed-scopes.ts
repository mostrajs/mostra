import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useMemo, useRef } from "react"
import type { Resolver, UseFormReturn } from "react-hook-form"
import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import {
  mapDocumentBlocks,
  buildEditedDocument,
} from "../../../../../lib/document/admin-shared"
import type { AdminDocumentResponse } from "../../../../hooks/api/documents/documents"
import type { DocumentFormValues } from "../../types/document-form"
import { listChangedNames } from "../utils/list-changed-names"
import { pickChangedScopes } from "../utils/pick-changed-scopes"
import { pickFilledSlugs } from "../utils/pick-filled-slugs"
import { applyNewBlockIds } from "../utils/apply-new-block-ids"
import { buildSavedValues } from "../utils/build-saved-values"
import { buildEditSchema } from "../utils/build-edit-schema"
import { listNewBlockIds } from "../utils/list-new-block-ids"

/**
 * Makes a form check and send only the validation scopes the editor changed, each whole, as
 * `pickChangedScopes` picks them. It keeps the values the form opened with or last saved, which the
 * editor's are compared with. Reading the document again does not move them, so another editor's save is
 * no change of this one's.
 *
 * @param collection - The collection, reduced to what the form edits.
 * @param defaults - The values the form opens with, read once.
 * @returns The form's resolver, whose result is the part to send, and `pickCheckedFields` for the live
 * validation. Also `applyAnswer`, called once a save or a publish passed, and the values the form wrote
 * itself.
 */
export const useChangedScopes = (
  collection: ClientCollection,
  defaults: Record<string, unknown>
) => {
  const savedValuesRef = useRef(defaults)
  // Per field, the value the form wrote itself last, so the editor's own typing can be told apart.
  const autoFilledRef = useRef<Record<string, string>>({})

  // The schema checks only the keys it gets, so one schema serves every choice of scopes. The fields a
  // publish needs are checked at publish, so a save checks the shape alone.
  const resolver = useMemo<Resolver<DocumentFormValues>>(() => {
    const validate = zodResolver(buildEditSchema(collection))

    return ({ document }, context, options) =>
      validate(
        {
          document: pickChangedScopes(
            collection,
            document,
            savedValuesRef.current,
            autoFilledRef.current
          ),
        },
        context,
        options
      )
  }, [collection])

  /**
   * Picks the fields the live validation checks: those a save would send.
   *
   * @param fields - The values of the form's fields, without its areas.
   * @returns The picked values, or `undefined` while no field changed.
   */
  const pickCheckedFields = useCallback(
    (fields: Record<string, unknown>) =>
      listChangedNames(fields, savedValuesRef.current, autoFilledRef.current)
        .length
        ? pickChangedScopes(
            collection,
            fields,
            savedValuesRef.current,
            autoFilledRef.current
          )
        : undefined,
    [collection]
  )

  /**
   * Takes the answer of a save or a publish into the form, which stays open. What a save sent becomes the
   * form's defaults, so the next one sends only what changed since. A slug the server filled goes into
   * the form, unless the form got another one meanwhile. A stored slug is the editor's from then on and
   * follows its source no more. A new block gets the id the server gave it.
   *
   * @param form - The document's form.
   * @param response - The answer.
   * @param submitted - The form's values when the editor saved. Left out for a publish, which sends none.
   * @param sent - The values the save sent. Left out for a publish.
   */
  const applyAnswer = (
    form: UseFormReturn<DocumentFormValues>,
    { document, latest_version }: AdminDocumentResponse,
    submitted: Record<string, unknown> = {},
    sent: Record<string, unknown> = {}
  ) => {
    const answered = buildEditedDocument(document, latest_version?.snapshot)
    const nextSavedValues = buildSavedValues(
      savedValuesRef.current,
      submitted,
      sent
    )
    const filled = pickFilledSlugs(collection.fields, nextSavedValues, answered)
    const newIds = listNewBlockIds(collection, nextSavedValues, answered)

    for (const [name, slug] of Object.entries(filled)) {
      const path = `document.${name}` as const
      const current = form.getValues(path)

      if (!current || current === autoFilledRef.current[name]) {
        form.setValue(path, slug)
      }
    }

    applyNewBlockIds(form, newIds)

    savedValuesRef.current = {
      ...mapDocumentBlocks(collection, nextSavedValues, (block, { path }) => {
        const added = newIds.find((newId) => newId.path === path)

        return added ? { ...block, id: added.id } : block
      }),
      ...filled,
    }
    autoFilledRef.current = Object.fromEntries(
      Object.entries(autoFilledRef.current).filter(
        ([name]) => !savedValuesRef.current[name]
      )
    )
    form.reset({ document: savedValuesRef.current }, { keepValues: true })
  }

  return { resolver, autoFilledRef, pickCheckedFields, applyAnswer }
}
