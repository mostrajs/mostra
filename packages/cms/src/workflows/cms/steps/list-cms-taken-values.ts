import { pluralize } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { addFieldDefaults } from "../../../lib/field/default-value/add-field-defaults"
import { getCollection } from "../../../lib/registry/container/get-collection"
import type { TakenValues } from "../types/taken-values"

export type ListCmsTakenValuesInput = {
  /** The collection's slug. */
  collection: string
  /** The submitted values. */
  document: Record<string, unknown>
  /** The document being edited, whose own values are not taken. */
  id?: string
}

type List = (
  filters: Record<string, unknown>,
  config: { select: string[] }
) => Promise<Record<string, unknown>[]>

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
    const { module, collection } = getCollection(container, input.collection)
    // The slug of a new document is built once its defaults are added, a source with one included.
    const document = input.id
      ? input.document
      : addFieldDefaults(collection.fields, input.document)
    const conditions: Record<string, unknown>[] = []

    for (const column of collection.unique) {
      const value = document[column]
      const source =
        document[
          collection.fields.find(({ name }) => name === column)?.from ?? ""
        ]
      // Only a slug column has a transform to build a value from its source.
      const base =
        typeof value === "string" && value
          ? value
          : column in collection.slugTransforms && typeof source === "string"
            ? collection.slugTransforms[column](source)
            : ""

      if (base) {
        conditions.push(
          { [column]: base },
          { [column]: { $like: `${base}-%` } }
        )
      }
    }

    if (!conditions.length) {
      return new StepResponse<TakenValues>({})
    }

    const rows = await container
      .resolve<Record<string, List>>(module)
      [`list${pluralize(collection.key)}`](
        input.id
          ? { $or: conditions, id: { $ne: input.id } }
          : { $or: conditions },
        { select: collection.unique }
      )

    return new StepResponse<TakenValues>(
      Object.fromEntries(
        collection.unique.map((column) => [
          column,
          rows
            .map((row) => row[column])
            .filter((value): value is string => typeof value === "string"),
        ])
      )
    )
  }
)
