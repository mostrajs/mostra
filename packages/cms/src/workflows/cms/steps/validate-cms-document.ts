import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { findDocumentErrors } from "../../../lib/document/schema/find-document-errors"
import { formatDocumentErrors } from "../../../lib/document/schema/document-errors"
import { formatAreaCountMessage } from "../../../lib/document/schema/utils/format-area-count-message"
import { isChecked } from "../../../lib/document/schema/utils/is-checked"
import { listCheckedNames } from "../../../lib/document/validation-scope/list-checked-names"
import { findMissingMedia } from "../../../lib/document/media/find-missing-media"
import { findMissingRelations } from "../../../lib/document/relations/find-missing-relations"
import { parseRichTextFields } from "../../../lib/document/rich-text/parse-rich-text-fields"
import { isRichTextField } from "../../../lib/field/utils/is-rich-text-field"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import { buildDocumentShape } from "../../../lib/document/blocks/build-document-shape"
import { listDocumentBlocks } from "../../../lib/document/blocks/list-document-blocks"
import { pickKeys } from "../../../lib/document/utils/pick-keys"
import { isStoredBlock } from "../../../lib/document/rows/utils/is-stored-block"
import type { RegistryCollection } from "../../../lib/collection/types/collection"
import type {
  DocumentShape,
  PlacedBlock,
} from "../../../lib/document/types/document-shape"
import type { DocumentError } from "../../../lib/document/types/document-errors"
import type { DocumentSchemaMode } from "../../../lib/document/types/document-schema"
import type { SubmittedBlock } from "../../../lib/document/types/document-write"
import type { MediaRead } from "../../../lib/document/types/media-read"
import type { RelatedDocuments } from "../types/related-documents"
import type { TakenValues } from "../types/taken-values"

export type ValidateCmsDocumentInput = {
  /** The collection's slug. */
  collection: string
  /** The document's values, after the defaults and the slugs are filled in. */
  document: Record<string, unknown>
  /**
   * Each area the body holds, under its name, when they are kept apart from `document`, which may hold
   * them itself; an area left out is not checked.
   */
  areas?: Record<string, SubmittedBlock[]>
  /**
   * The names of the fields and areas in the body, before the server adds any. Only their validation
   * scopes are checked, each whole. Left out, as a publish leaves it, the whole document is checked.
   */
  submitted?: string[]
  /**
   * The names of the slugs the server filled, from `prepare-cms-document-input`, each checked whatever
   * scope the body touches. The other values the server adds are not checked outside those scopes.
   */
  filled_slugs?: string[]
  taken: TakenValues
  /** The document as stored, when an existing one is edited; the values are checked over it. */
  stored?: Record<string, unknown>
  /**
   * `publish` for a publish, which requires the fields a publish needs; left out, `publish` for a
   * published document or any document of a collection without drafts, and `shape` otherwise, so a
   * live document keeps what a publish required.
   */
  mode?: DocumentSchemaMode
  /** Return the problems instead of throwing, for a workflow that only reports them. */
  report?: boolean
  /**
   * The media records the submitted values name, as `list-cms-document-media` read them; a submitted value
   * without a record is refused. Left out, media values are not checked.
   */
  media?: MediaRead
  /**
   * The live documents the submitted relationship fields name, as `list-cms-related-documents` read
   * them; an id that names none is refused. Left out, relationship values are not checked.
   */
  related?: RelatedDocuments
}

export type ValidateCmsDocumentOutput = {
  /** Every problem found; empty when the document can be written. */
  errors: DocumentError[]
}

/**
 * Builds the document as it will be after the write: the stored values of its editable fields, with the body
 * over them.
 *
 * @param collection - The document's collection.
 * @param body - The submitted values, with the areas the body holds under their names.
 * @param stored - The document as stored, or nothing for a new one.
 * @returns The document.
 */
const buildCheckedDocument = (
  collection: RegistryCollection,
  body: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): Record<string, unknown> => {
  if (!stored) {
    return body
  }

  const names = collection.fields.map(({ name }) => name)
  const richTextFields = collection.fields.filter(isRichTextField)

  return {
    // A stored rich text is the column's JSON, checked as the document a body sends.
    ...parseRichTextFields(pickKeys(stored, names), richTextFields),
    ...body,
  }
}

/**
 * Fills in the mode of the check when the caller gives none. A write that goes live is checked as a publish:
 * any write in a collection without drafts, a create included, and a save of a published document.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns The mode.
 */
const prepareMode = (
  { drafts }: RegistryCollection,
  { mode, stored }: ValidateCmsDocumentInput
): DocumentSchemaMode => {
  if (mode) {
    return mode
  }

  return !drafts || stored?.mostra_status === "published" ? "publish" : "shape"
}

/**
 * Tells whether a block's area allows its type.
 *
 * @param placed - The block with its place.
 * @returns Whether it does.
 */
const isAllowedInArea = ({ block, area }: PlacedBlock): boolean =>
  area.blocks.includes(block.mostra_block_type as string)

/**
 * Tells whether two blocks have the same place: the area of the same name, in the document itself or in the
 * same block.
 *
 * @param placed - A block with its place.
 * @param other - Another one.
 * @returns Whether the place is the same.
 */
const hasSamePlace = (placed: PlacedBlock, other: PlacedBlock): boolean => {
  const parentId = placed.parent?.id ?? null
  const otherParentId = other.parent?.id ?? null

  return placed.area.name === other.area.name && parentId === otherParentId
}

/**
 * Tells whether the stored document has a block already, in the same place.
 *
 * @param placed - The submitted block with its place.
 * @param storedBlocks - The blocks of the stored document.
 * @returns Whether it does.
 */
const isStoredInPlace = (
  placed: PlacedBlock,
  storedBlocks: PlacedBlock[]
): boolean =>
  storedBlocks.some(
    (stored) =>
      isStoredBlock(placed.block, stored.block) && hasSamePlace(placed, stored)
  )

/**
 * Finds each block, at any depth, of a type its area does not allow whose id is not a stored block of that
 * type in that same area of the same document or block. Only a stored block may stay where its type is no
 * longer allowed.
 *
 * @param shape - Where the document holds its blocks.
 * @param document - The document as checked, with the areas it holds under their names.
 * @param stored - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns One error per such block, at the block's path.
 */
const findStaleBlockErrors = (
  shape: DocumentShape,
  document: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): DocumentError[] => {
  const storedBlocks = stored ? listDocumentBlocks(shape, stored) : []

  const staleBlocks = listDocumentBlocks(shape, document).filter(
    (placed) =>
      !isAllowedInArea(placed) && !isStoredInPlace(placed, storedBlocks)
  )

  return staleBlocks.map(({ path }) => ({
    path,
    message: "This block type is not allowed here",
  }))
}

/**
 * Finds each block, at any depth, whose id a block earlier in the document already has. A write would
 * turn the two into one row, and a block sent inside its own area into a cycle no read reaches, so
 * the body must hold each id once. A new block, sent without an id, is never a repeat.
 *
 * @param shape - Where the document holds its blocks.
 * @param document - The document as checked, with the areas it holds under their names.
 * @returns One error per repeat, at the repeating block's path.
 */
const findRepeatedBlockErrors = (
  shape: DocumentShape,
  document: Record<string, unknown>
): DocumentError[] => {
  const errors: DocumentError[] = []
  const seenIds = new Set<unknown>()

  for (const { block, path } of listDocumentBlocks(shape, document)) {
    if (block.id === undefined) {
      continue
    }

    if (seenIds.has(block.id)) {
      errors.push({ path, message: "This block is sent more than once" })
    }

    seenIds.add(block.id)
  }

  return errors
}

/**
 * Finds the blocks that are sent more than once and those whose type is not allowed where they are. A report
 * leaves the second check to the save.
 *
 * @param shape - Where the document holds its blocks.
 * @param document - The document as checked, with the areas it holds under their names.
 * @param input - The step's input.
 * @returns One error per such block, at its path.
 */
const findBlockErrors = (
  shape: DocumentShape,
  document: Record<string, unknown>,
  { report, stored }: ValidateCmsDocumentInput
): DocumentError[] => {
  const repeatedErrors = findRepeatedBlockErrors(shape, document)

  return report
    ? repeatedErrors
    : [...repeatedErrors, ...findStaleBlockErrors(shape, document, stored)]
}

/**
 * Finds each unique column whose submitted value another live document has.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns One error per such column, at its name.
 */
const findTakenValueErrors = (
  { unique }: RegistryCollection,
  { document, taken }: ValidateCmsDocumentInput
): DocumentError[] => {
  const errors: DocumentError[] = []

  for (const column of unique) {
    const value = document[column]

    if (typeof value === "string" && taken[column]?.includes(value)) {
      errors.push({
        path: column,
        message: `"${value}" is used by another document`,
      })
    }
  }

  return errors
}

/**
 * Lists the fields and areas a save checks:
 * - Those of every validation scope the body touches.
 * - The slugs filled in by the server, whose scope the body may not touch.
 * - On a singleton's create, the fields whose column needs a value, as no row can be written without them.
 *
 * A default the server added is checked with its scope alone.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns The names, or `undefined` for the whole document. It is checked whole without `submitted`, for a
 * new document of a list, and in a collection that checks the whole document at every save.
 */
const listNamesToCheck = (
  collection: RegistryCollection,
  { submitted, filled_slugs = [], stored }: ValidateCmsDocumentInput
): string[] | undefined => {
  if (
    !submitted ||
    collection.validationScopeMode === "document" ||
    (!stored && !collection.singleton)
  ) {
    return undefined
  }

  const scopeNames = listCheckedNames(collection.validationScopes, submitted)
  const names = [...scopeNames, ...filled_slugs]

  return stored ? names : [...names, ...collection.requiredColumns]
}

/**
 * Finds each area with too few or too many blocks, by the blocks stored in it. It looks at the areas a
 * singleton's save checks and its body leaves out. The blocks themselves were checked when they were saved. A
 * list's create form shows no areas, so an area its documents never had is no error.
 *
 * @param collection - The document's collection.
 * @param names - The names the save checks, or `undefined` for every one.
 * @param document - The document as checked, with the areas the body holds under their names.
 * @param stored - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns One error per such area, at its name.
 */
const findUnsentAreaErrors = (
  { areas, singleton }: RegistryCollection,
  names: string[] | undefined,
  document: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): DocumentError[] => {
  if (!singleton) {
    return []
  }

  const errors: DocumentError[] = []

  for (const { name, minRows, maxRows } of areas) {
    if (name in document || !isChecked(names, name)) {
      continue
    }

    const blocks = (stored?.[name] ?? []) as unknown[]

    if (minRows && blocks.length < minRows) {
      const message = formatAreaCountMessage("minRows", minRows)

      errors.push({ path: name, message })
    } else if (maxRows && blocks.length > maxRows) {
      const message = formatAreaCountMessage("maxRows", maxRows)

      errors.push({ path: name, message })
    }
  }

  return errors
}

/**
 * Checks a document before it is written.
 *
 * Runs the `shape` schema again, the fields' `serverValidation` schemas included, so a filled-in slug is
 * checked too and a caller of the workflow that skips the route's middleware is still refused. Then
 * finds each unique column's value the body sends, or a slug filled in, that a live document already
 * holds.
 *
 * With `submitted`, a save checks only the validation scopes the body touches, each whole: its fields and its
 * areas. In a singleton, that includes the number of blocks stored in an area the body leaves out. An
 * optional scope, such as a tab with `validationScope`, passes when the save leaves all of it empty. A slug
 * the server filled in is checked alone, and a singleton's create needs the columns that are not nullable and
 * have no default. A field outside them blocks nothing, whatever it holds, though the collection's rules read
 * it. The whole document is checked without `submitted`, for a new document of a list, and in a collection
 * whose `validationScope` is `"document"`.
 *
 * On an edit the body may leave fields out, so the document is checked as it will be after the write:
 * the stored values of its editable fields, a rich text parsed into its document, with the submitted ones
 * over them. A published document is checked with the `publish` schema, and so is a publish and any write in
 * a collection without drafts. The areas the body holds are checked with the registry's blocks, and a block
 * of a type its area does not allow passes only as a stored block of that area. A block id the body holds
 * more than once, at any depth, is refused at each repeat.
 *
 * A media value the body sends is refused when the provider found no record for it, and a
 * relationship's id when it names no live document of its target; one the body leaves out is not
 * checked.
 *
 * In `report` mode it returns every problem. Otherwise it returns no errors or throws. The report leaves the
 * stored-block check to the save.
 *
 * @throws `INVALID_DATA` with a line per problem of the shape, or `DUPLICATE_ERROR` with a line per
 * taken value, unless in `report` mode.
 */
export const validateCmsDocumentStep = createStep(
  "validate-cms-document",
  async (input: ValidateCmsDocumentInput, { container }) => {
    const registry = getRegistry(container)
    const { collection } = getCollection(container, input.collection)
    const { stored } = input
    const body = { ...input.document, ...input.areas }
    const document = buildCheckedDocument(collection, body, stored)
    const mode = prepareMode(collection, input)
    const names = listNamesToCheck(collection, input)

    const shapeErrors = findDocumentErrors(registry, collection, document, {
      mode,
      checked: names,
      scopes: names && collection.validationScopes,
    })
    const unsentAreaErrors =
      mode === "publish"
        ? findUnsentAreaErrors(collection, names, document, stored)
        : []
    // Only a document that fits its shape has its areas as lists of blocks.
    const blockErrors = shapeErrors.length
      ? []
      : findBlockErrors(
          buildDocumentShape(registry, collection),
          document,
          input
        )
    const mediaErrors = input.media ? findMissingMedia(body, input.media) : []
    const relationErrors = input.related
      ? findMissingRelations(collection.fields, input.document, input.related)
      : []
    const errors = [
      ...shapeErrors,
      ...unsentAreaErrors,
      ...blockErrors,
      ...mediaErrors,
      ...relationErrors,
    ]
    const takenErrors = findTakenValueErrors(collection, input)

    if (input.report) {
      return new StepResponse<ValidateCmsDocumentOutput>({
        errors: [...errors, ...takenErrors],
      })
    }

    if (errors.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        formatDocumentErrors(errors)
      )
    }

    if (takenErrors.length) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        formatDocumentErrors(takenErrors)
      )
    }

    return new StepResponse<ValidateCmsDocumentOutput>({ errors: [] })
  }
)
