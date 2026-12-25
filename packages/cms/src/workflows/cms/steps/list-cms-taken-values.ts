import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { buildValuesWithDefaults } from "../../../lib/field"
import {
  formatGeneratedMethodName,
  GeneratedMethodVerb,
} from "../../../lib/model"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryCollection } from "../../../lib/collection"
import type { TakenValues } from "../types/taken-values"
import { buildSlug } from "../utils/build-slug"
import { isFilledText } from "../utils/is-filled-text"
import { formatSuffixedPattern } from "../utils/suffixed-value"
import { FieldType } from "../../../lib/config"

export type ListCmsTakenValuesInput = {
  /** The collection's slug. */
  collection: string
  /** The submitted values. */
  document: Record<string, unknown>
  /** The document being edited, whose own values are not taken. */
  id?: string
}

type GeneratedListMethod = (
  filters: Record<string, unknown>,
  config: { select: string[] }
) => Promise<Record<string, unknown>[]>

/**
 * Finds the value a unique column is looked up by: the one sent or, for an empty slug, the one built from its
 * source.
 *
 * @param collection - The document's collection.
 * @param column - The unique column.
 * @param document - The submitted values.
 * @returns The value, or `undefined` when there is nothing to look up.
 */
const findWantedValue = (
  collection: RegistryCollection,
  column: string,
  document: Record<string, unknown>
): string | undefined => {
  const value = document[column]

  if (isFilledText(value)) {
    return value
  }

  const field = collection.fields.find(({ name }) => name === column)

  if (field?.kind !== FieldType.SLUG) {
    return undefined
  }

  return buildSlug(collection, field, document) || undefined
}

/**
 * Lists the texts the rows hold in a column.
 *
 * @param rows - The rows read.
 * @param column - The column.
 * @returns The texts, without an empty column's `null`.
 */
const listTextValues = (
  rows: Record<string, unknown>[],
  column: string
): string[] =>
  rows
    .map((row) => row[column])
    .filter((value): value is string => typeof value === "string")

/**
 * Reads which values of the collection's unique columns are taken by live documents.
 *
 * A column with a submitted value is looked up by that value. An empty slug column is looked up by the slug
 * its field's `serverTransform` builds from the source. When a new document leaves the source out, its
 * `defaultValue` takes its place. Either is looked up with any `-<n>` suffix as well, so a free value can be
 * picked or suggested. Soft-deleted documents are left out by the generated list method, so their values are
 * free, and so is the edited document's when `id` names it. Without anything to look up, nothing is read.
 */
export const listCmsTakenValuesStep = createStep(
  "list-cms-taken-values",
  async (input: ListCmsTakenValuesInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    // The slug of a new document is built once its defaults are added, a source with one included.
    const document = input.id
      ? input.document
      : buildValuesWithDefaults(collection.fields, input.document)
    const conditions = collection.uniqueColumns.flatMap((column) => {
      const wanted = findWantedValue(collection, column, document)

      return wanted
        ? [
            { [column]: wanted },
            { [column]: { $like: formatSuffixedPattern(wanted) } },
          ]
        : []
    })

    if (!conditions.length) {
      return new StepResponse<TakenValues>({})
    }

    const contentService = container.resolve<
      Record<string, GeneratedListMethod>
    >(registry.module)
    const filters: Record<string, unknown> = { $or: conditions }

    if (input.id) {
      filters.id = { $ne: input.id }
    }

    const rows = await contentService[
      formatGeneratedMethodName(GeneratedMethodVerb.LIST, collection.key)
    ](filters, {
      select: collection.uniqueColumns,
    })

    const taken: TakenValues = {}

    for (const column of collection.uniqueColumns) {
      taken[column] = listTextValues(rows, column)
    }

    return new StepResponse<TakenValues>(taken)
  }
)
