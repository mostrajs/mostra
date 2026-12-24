import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { addDefaultValues, splitDocumentAreas } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryCollection } from "../../../lib/collection"
import type { RegistryField } from "../../../lib/field"
import { buildSlug } from "../utils/build-slug"
import { formatFreeValue } from "../utils/format-free-value"
import type { TakenValues } from "../types/taken-values"
import type { PreparedDocument } from "../types/prepared-document"
import { isFilledText } from "../utils/is-filled-text"
import { FieldType } from "../../../lib/config"

export type PrepareCmsDocumentInputInput = {
  /** The collection's slug. */
  collection: string
  /** The admin user who writes the document. */
  actor_id: string
  /** The submitted values. */
  document: Record<string, unknown>
  taken_values: TakenValues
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
 * @param fieldValues - The values the body holds.
 * @param stored - The document as stored, or nothing for a new one.
 * @returns Whether it is a slug to fill.
 */
const isSlugToFill = (
  { name, kind }: RegistryField,
  fieldValues: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): boolean => {
  if (kind !== FieldType.SLUG) {
    return false
  }

  if (name in fieldValues) {
    return !isFilledText(fieldValues[name])
  }

  return !stored?.[name]
}

/**
 * Fills each empty slug field from its source column, the body's or else the stored one, through the
 * field's `serverTransform`, as `isSlugToFill` decides which. A slug gets the first free form of
 * `formatFreeValue` and stays empty when the source gives none.
 *
 * @param collection - The document's collection.
 * @param fieldValues - The document's values, which it fills.
 * @param stored - The document as stored, or nothing for a new one.
 * @param takenValues - The unique values live documents hold.
 * @returns The names of the slugs it filled.
 */
const addFreeSlugs = (
  collection: RegistryCollection,
  fieldValues: Record<string, unknown>,
  stored: Record<string, unknown> | undefined,
  takenValues: TakenValues
): string[] => {
  const filledSlugs: string[] = []

  for (const field of collection.fields) {
    if (!isSlugToFill(field, fieldValues, stored)) {
      continue
    }

    const slug = buildSlug(collection, field, { ...stored, ...fieldValues })

    if (slug) {
      fieldValues[field.name] = formatFreeValue(
        slug,
        takenValues[field.name] ?? []
      )
      filledSlugs.push(field.name)
    }
  }

  return filledSlugs
}

/**
 * Readies a document's values for validation and writing, for a new document or an edit, in this order:
 *
 * 1. A new document gets every field it leaves out: the config's `defaultValue`, `false` for a switch, or
 *    `null`. So does each new block, in a stored document too. An edit adds nothing to the fields it
 *    leaves out, and a value that is sent stays, `null` included.
 * 2. The areas the body holds are kept apart from the values, as they are written to their own rows.
 * 3. `addFreeSlugs` fills the empty slugs, and their names are returned as `filled_slugs`. The validation
 *    after this step checks a built slug against the slug format too.
 * 4. Authorship comes from the actor and is kept apart from the values, which hold only what the editor
 *    may write. A new document gets `mostra_created_by` and `mostra_updated_by`, an edit
 *    `mostra_updated_by` alone.
 */
export const prepareCmsDocumentInputStep = createStep(
  "prepare-cms-document-input",
  async (input: PrepareCmsDocumentInputInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const document = addDefaultValues(
      registry,
      collection,
      input.document,
      input.stored
    )
    const { ownValues: fieldValues, areas } = splitDocumentAreas(
      collection,
      document
    )
    const filledSlugs = addFreeSlugs(
      collection,
      fieldValues,
      input.stored,
      input.taken_values
    )

    const preparedDocument: PrepareCmsDocumentInputOutput = {
      field_values: fieldValues,
      areas,
      filled_slugs: filledSlugs,
      mostra_updated_by: input.actor_id,
    }

    if (!input.stored) {
      preparedDocument.mostra_created_by = input.actor_id
    }

    return new StepResponse<PrepareCmsDocumentInputOutput>(preparedDocument)
  }
)
