import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { DocumentStatus } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsVersionRecord } from "../types/version-record"

/** Which stream the versions are read from: one, or every stream, as deleting a document reads them. */
type VersionStream =
  | {
      /** The stream: `null` for the base values and the layout of blocks, or a language's code. */
      locale: string | null
      every_locale?: never
    }
  | {
      /** Every stream of the document. */
      every_locale: true
      locale?: never
    }

export type ListCmsVersionsInput = VersionStream & {
  /** The collection's slug. */
  collection: string
  /** One document, or several, as a page of documents is. */
  document_id: string | string[]
  /** Only the latest version, or only the others. */
  latest?: boolean
  /** Only the drafts, or only the published versions. */
  status?: DocumentStatus
  /** Read the snapshots too; left out, a list stays light. */
  with_snapshot?: boolean
  /** A page of versions; every version when left out. */
  limit?: number
  offset?: number
}

export type ListCmsVersionsOutput = {
  versions: CmsVersionRecord[]
  count: number
}

/** The columns a version is read with, its snapshot apart. */
const VERSION_COLUMNS = [
  "id",
  "collection",
  "document_id",
  "locale",
  "version",
  "status",
  "change_type",
  "restored_from",
  "latest",
  "changed_fields",
  "draft_fields",
  "created_by",
  "created_at",
]

/**
 * Builds the filters of the versions: their document or documents, their stream, and which of its
 * versions.
 *
 * @param input - The step's input.
 * @returns The filters.
 */
const buildVersionFilters = (
  input: ListCmsVersionsInput
): Record<string, unknown> => {
  const { collection, document_id, latest, status } = input
  const filters: Record<string, unknown> = { collection, document_id }

  if (!input.every_locale) {
    filters.locale = input.locale
  }

  if (latest !== undefined) {
    filters.latest = latest
  }

  if (status) {
    filters.status = status
  }

  return filters
}

/**
 * Builds the page read, every version when the input has no limit.
 *
 * @param input - The step's input.
 * @returns The number of versions to take and to skip, or nothing.
 */
const buildVersionPage = ({
  limit,
  offset = 0,
}: ListCmsVersionsInput): { take?: number; skip?: number } =>
  limit === undefined ? {} : { take: limit, skip: offset }

/**
 * Lists the live versions of a document, or of several, in one stream or in every stream, newest first,
 * with the total count.
 *
 * Snapshots are read only when asked for, as a history page needs none. With `latest: true` it answers
 * the version the Admin edits, or none for a document saved before versions.
 */
export const listCmsVersionsStep = createStep(
  "list-cms-versions",
  async (input: ListCmsVersionsInput, { container }) => {
    const filters = buildVersionFilters(input)
    const select = input.with_snapshot
      ? [...VERSION_COLUMNS, "snapshot"]
      : VERSION_COLUMNS
    const page = buildVersionPage(input)

    const [versions, count] = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .listAndCountMostraCmsVersions(filters, {
        select,
        order: { version: "DESC" },
        ...page,
      })

    return new StepResponse<ListCmsVersionsOutput>({
      versions: versions as CmsVersionRecord[],
      count,
    })
  }
)
