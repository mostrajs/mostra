import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { addDefaultValues } from "../../../lib/document/rows/add-default-values"
import { splitDocumentAreas } from "../../../lib/document/areas/split-document-areas"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryField } from "../../../lib/field/types/field"
import { buildSlug } from "../utils/build-slug"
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
 * Tells whether the server fills a field: an empty slug field, unless an edit leaves out a slug that is
 * stored.
 *
 * @param field - The field.
 * @param values - The values the body holds.
 * @param stored - The document as stored, or nothing for a new one.
 * @returns Whether it is a slug to fill.
 */
const isSlugToFill = (
  { name, kind }: RegistryField,
  values: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): boolean => {
  if (kind !== "slug") {
    return false
  }

  if (name in values) {
    return typeof values[name] !== "string" || !values[name]
  }

  return !stored?.[name]
}

/**
 * Readies a document's values for validation and writing, for a new document or an edit.
 *
 * A new document gets every field it leaves out: the config's `defaultValue`, `false` for a switch, or
 * `null`. So does each new block, in a stored document too. An edit adds nothing to the fields it leaves
 * out, and a value that is sent stays, `null` included.
 *
 * Then each empty slug field is filled from its source column through the field's `serverTransform`. It gets
 * the first of `<slug>`, `<slug>-2`, `<slug>-3` that `taken` does not hold. It stays empty when the source
 * gives no slug. The validation after this step checks a built slug against the slug format too. A submitted
 * slug is kept as it is. On an edit, a slug the body sends empty is filled from the body's source or else the
 * stored one. So is a slug it leaves out while it is stored empty. A stored slug the body leaves out stays as
 * stored. The names of the filled slugs are returned as `filled_slugs`.
 *
 * Authorship comes from the actor and is kept apart from the values, which hold only what the editor may
 * write. A new document gets `mostra_created_by` and `mostra_updated_by`, an edit `mostra_updated_by` alone.
 * The areas the body holds are kept apart too, as they are written to their own rows.
 */
export const prepareCmsDocumentInputStep = createStep(
  "prepare-cms-document-input",
  async (input: PrepareCmsDocumentInputInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const document = addDefaultValues(
      registry,
      collection,
      input.document,
      input.stored
    )
    const { values, areas } = splitDocumentAreas(collection, document)
    const filledSlugs: string[] = []

    for (const field of collection.fields) {
      if (!isSlugToFill(field, values, input.stored)) {
        continue
      }

      const slug = buildSlug(collection, field, { ...input.stored, ...values })

      if (slug) {
        values[field.name] = findFreeValue(slug, input.taken[field.name] ?? [])
        filledSlugs.push(field.name)
      }
    }

    const output: PrepareCmsDocumentInputOutput = {
      values,
      areas,
      filled_slugs: filledSlugs,
      mostra_updated_by: input.actor_id,
    }

    if (!input.stored) {
      output.mostra_created_by = input.actor_id
    }

    return new StepResponse<PrepareCmsDocumentInputOutput>(output)
  }
)
