import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { addDefaultValues } from "../../../lib/document/add-default-values"
import { splitDocumentAreas } from "../../../lib/document/split-document-areas"
import { getCollection } from "../../../lib/registry/get-collection"
import { getRegistry } from "../../../lib/registry/get-registry"
import { findFreeValue } from "../utils/find-free-value"
import type { TakenValues } from "../types/taken-values"
import type { PreparedDocument } from "../types/prepared-document"

export type PrepareCmsDocumentInputInput = {
  /** The collection's slug. */
  collection: string
  /** The admin user who writes the document. */
  actor_id: string
  /** The submitted values. */
  document: Record<string, unknown>
  taken: TakenValues
  /** The document as stored, when an existing one is edited. */
  stored?: Record<string, unknown>
}

export type PrepareCmsDocumentInputOutput = PreparedDocument & {
  /** The names of the slugs filled from their source, which a save checks whatever the body touches. */
  filled_slugs: string[]
}

/**
 * Readies a document's values for validation and writing, for a new document or an edit.
 *
 * A new document gets every field it leaves out: the config's `defaultValue`, `false` for a switch, or
 * `null`. So does each new block, in a stored document too. An edit adds nothing to the fields it leaves
 * out, and a value that is sent stays, `null` included.
 *
 * Then each empty slug field is filled from its source column through the field's `serverTransform`, with
 * the first of `<slug>`, `<slug>-2`, `<slug>-3` that `taken` does not hold. It stays empty when the source
 * gives no slug. The validation after this step checks a built slug against the slug format too. A submitted
 * slug is kept as it is. On an edit, a slug the body sends empty is filled from the body's source or else
 * the stored one. A slug the body leaves out is filled when it is stored empty and the body has its
 * source. Otherwise it stays as stored. The names of the filled slugs are returned as `filled_slugs`.
 *
 * Authorship comes from the actor and is kept apart from the values, which hold only what the editor may
 * write: a new document gets `mostra_created_by` and `mostra_updated_by`, an edit `mostra_updated_by`
 * alone. The areas the body holds are kept apart too, as they are written to their own rows.
 */
export const prepareCmsDocumentInputStep = createStep(
  "prepare-cms-document-input",
  async (input: PrepareCmsDocumentInputInput, { container }) => {
    const { collection } = getCollection(container, input.collection)
    const { values, areas } = splitDocumentAreas(
      collection,
      addDefaultValues(
        getRegistry(container),
        collection,
        input.document,
        input.stored
      )
    )
    const filledSlugs: string[] = []

    for (const field of collection.fields) {
      const current = values[field.name]

      if (field.kind !== "slug" || (typeof current === "string" && current)) {
        continue
      }

      const from = field.from ?? ""

      if (
        input.stored &&
        !(field.name in values) &&
        (input.stored[field.name] || !(from in values))
      ) {
        continue
      }

      const source = from in values ? values[from] : input.stored?.[from]
      const base =
        typeof source === "string"
          ? collection.slugTransforms[field.name](source)
          : ""

      if (!base) {
        continue
      }

      values[field.name] = findFreeValue(base, input.taken[field.name] ?? [])
      filledSlugs.push(field.name)
    }

    if (input.stored) {
      return new StepResponse<PrepareCmsDocumentInputOutput>({
        values,
        areas,
        filled_slugs: filledSlugs,
        mostra_updated_by: input.actor_id,
      })
    }

    return new StepResponse<PrepareCmsDocumentInputOutput>({
      values,
      areas,
      filled_slugs: filledSlugs,
      mostra_created_by: input.actor_id,
      mostra_updated_by: input.actor_id,
    })
  }
)
