import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  findDocumentErrors,
  formatDocumentErrors,
  formatAreaCountMessage,
  isChecked,
  listCheckedNames,
  findMissingMedia,
  findMissingRelations,
  parseRichTextFields,
  buildDocumentRead,
  buildDocumentShape,
  listDocumentBlocks,
  pickKeys,
  isStoredBlock,
  type DocumentShape,
  type PlacedBlock,
  type DocumentError,
  DocumentSchemaMode,
  type SubmittedBlock,
  type MediaRecords,
  type LiveRelatedIds,
} from "../../../lib/document"
import { isAllowedInArea } from "../../../lib/area"
import { isRichTextField } from "../../../lib/field"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryCollection } from "../../../lib/collection"
import type { Registry } from "../../../lib/registry"
import type { TakenValues } from "../types/taken-values"
import { ValidationScopeMode } from "../../../lib/config"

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
  submitted_fields?: string[]
  /**
   * The names of the slugs the server filled, from `prepare-cms-document-input`, each checked whatever
   * scope the body touches. The other values the server adds are not checked outside those scopes.
   */
  filled_slugs?: string[]
  taken_values: TakenValues
  /** The document as stored, when an existing one is edited; the values are checked over it. */
  stored?: Record<string, unknown>
  /**
   * `publish` for a write that goes live, which requires the fields a publish needs, and `shape` for a
   * draft. The caller decides it, as `prepareSaveMode` does for a save.
   */
  mode: DocumentSchemaMode
  /** Return the problems instead of throwing, for a workflow that only reports them. */
  report?: boolean
  /**
   * The media records the submitted values name, as `list-cms-document-media` read them; a submitted value
   * without a record is refused. Left out, media values are not checked.
   */
  media_read?: MediaRecords
  /**
   * The live documents the submitted relationship fields name, as `list-cms-related-documents` read
   * them; an id that names none is refused. Left out, relationship values are not checked.
   */
  related?: LiveRelatedIds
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
 * Tells whether two blocks have the same place: the area of the same name, in the document itself or in the
 * same stored block. A new block's area is no stored place, though its parent has no id, as the document
 * has none, and an area of the document and one of a block type may share a name.
 *
 * @param placed - A block with its place.
 * @param other - Another one.
 * @returns Whether the place is the same.
 */
const hasSamePlace = (placed: PlacedBlock, other: PlacedBlock): boolean => {
  if (placed.area.name !== other.area.name) {
    return false
  }

  if (placed.parent && placed.parent.id === undefined) {
    return false
  }

  return (placed.parent?.id ?? null) === (other.parent?.id ?? null)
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
 * @param checkedDocument - The document as checked, with the areas it holds under their names.
 * @param stored - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns One error per such block, at the block's path.
 */
const findDisallowedBlockErrors = (
  shape: DocumentShape,
  checkedDocument: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): DocumentError[] => {
  const storedBlocks = stored ? listDocumentBlocks(shape, stored) : []
  const disallowedBlocks = listDocumentBlocks(shape, checkedDocument).filter(
    (placed) =>
      !isAllowedInArea(placed.area, placed.block.mostra_block_type as string) &&
      !isStoredInPlace(placed, storedBlocks)
  )

  return disallowedBlocks.map(({ path }) => ({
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
 * @param checkedDocument - The document as checked, with the areas it holds under their names.
 * @returns One error per repeat, at the repeating block's path.
 */
const findRepeatedBlockErrors = (
  shape: DocumentShape,
  checkedDocument: Record<string, unknown>
): DocumentError[] => {
  const errors: DocumentError[] = []
  const seenIds = new Set<unknown>()

  for (const { block, path } of listDocumentBlocks(shape, checkedDocument)) {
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
 * Finds each unique column whose submitted value another live document has.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns One error per such column, at its name.
 */
const findTakenValueErrors = (
  { uniqueColumns }: RegistryCollection,
  { document, taken_values }: ValidateCmsDocumentInput
): DocumentError[] => {
  const errors: DocumentError[] = []

  for (const column of uniqueColumns) {
    const value = document[column]

    if (typeof value === "string" && taken_values[column]?.includes(value)) {
      errors.push({
        path: column,
        message: `"${value}" is used by another document`,
      })
    }
  }

  return errors
}

/**
 * Tells whether a save checks the whole document: without `submitted_fields`, in a collection that checks the
 * whole document at every save, and for a new document of a list.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns Whether the whole document is checked.
 */
const isCheckedWhole = (
  { validationScopeMode, singleton }: RegistryCollection,
  { submitted_fields, stored }: ValidateCmsDocumentInput
): boolean =>
  !submitted_fields ||
  validationScopeMode === ValidationScopeMode.DOCUMENT ||
  (!stored && !singleton)

/**
 * Tells whether a save creates a singleton's document.
 *
 * @param collection - The document's collection.
 * @param stored - The document as stored, or nothing for a new one.
 * @returns Whether it is a singleton with nothing stored.
 */
const isSingletonCreate = (
  { singleton }: RegistryCollection,
  stored: Record<string, unknown> | undefined
): boolean => singleton && !stored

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
 * @returns The names, or `undefined` when `isCheckedWhole` checks the whole document.
 */
const listNamesToCheck = (
  collection: RegistryCollection,
  input: ValidateCmsDocumentInput
): string[] | undefined => {
  if (isCheckedWhole(collection, input)) {
    return undefined
  }

  const { submitted_fields = [], filled_slugs = [], stored } = input
  const scopeNames = listCheckedNames(
    collection.validationScopes,
    submitted_fields
  )
  const names = [...scopeNames, ...filled_slugs]

  return isSingletonCreate(collection, stored)
    ? [...names, ...collection.requiredColumns]
    : names
}

/**
 * Finds each area with too few or too many blocks, by the blocks stored in it, among the areas the save
 * checks and its body leaves out. The blocks themselves were checked when they were saved.
 *
 * @param collection - The document's collection.
 * @param names - The names the save checks, or `undefined` for every one.
 * @param checkedDocument - The document as checked, with the areas the body holds under their names.
 * @param stored - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns One error per such area, at its name.
 */
const findUnsentAreaErrors = (
  { areas }: RegistryCollection,
  names: string[] | undefined,
  checkedDocument: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): DocumentError[] => {
  const errors: DocumentError[] = []

  for (const { name, minRows, maxRows } of areas) {
    if (name in checkedDocument || !isChecked(names, name)) {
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

/** What a write breaks: the problems of the document, and the unique values others hold. */
type WriteErrors = { errors: DocumentError[]; takenErrors: DocumentError[] }

/**
 * Finds what a write breaks, in this order: the schema of the `mode` over the checked document, the
 * blocks a singleton's publish leaves out of its areas, the repeated and the disallowed blocks, the
 * media and the relationships without a record, and the taken unique values.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns The problems, the taken values apart.
 */
const findWriteErrors = (
  registry: Registry,
  collection: RegistryCollection,
  input: ValidateCmsDocumentInput
): WriteErrors => {
  const { mode, stored } = input
  const body = { ...input.document, ...input.areas }
  const checkedDocument = buildCheckedDocument(collection, body, stored)
  const names = listNamesToCheck(collection, input)
  const shapeErrors = findDocumentErrors(
    registry,
    collection,
    checkedDocument,
    {
      mode,
      checkedNames: names,
      scopes: names && collection.validationScopes,
    }
  )
  const errors = [...shapeErrors]

  // A list's create form shows no areas, so an area its documents never had is no error.
  if (mode === DocumentSchemaMode.PUBLISH && collection.singleton) {
    errors.push(
      ...findUnsentAreaErrors(collection, names, checkedDocument, stored)
    )
  }

  // Only a document that fits its shape has its areas as lists of blocks.
  if (!shapeErrors.length) {
    const shape = buildDocumentShape(registry, collection)

    errors.push(...findRepeatedBlockErrors(shape, checkedDocument))

    // A report leaves the stored-block check to the save.
    if (!input.report) {
      errors.push(...findDisallowedBlockErrors(shape, checkedDocument, stored))
    }
  }

  if (input.media_read) {
    const documentRead = buildDocumentRead(
      registry,
      collection,
      input.media_read
    )

    errors.push(...findMissingMedia(body, documentRead))
  }

  if (input.related) {
    errors.push(
      ...findMissingRelations(collection.fields, input.document, input.related)
    )
  }

  const takenErrors = findTakenValueErrors(collection, input)

  return { errors, takenErrors }
}

/**
 * Checks a document before it is written, through `findWriteErrors`, and returns or throws what it finds:
 *
 * 1. The document is checked as it will be after the write, with the schema of the `mode` the caller
 *    passes: on an edit, the stored values of its editable fields, a rich text parsed into its document,
 *    with the submitted ones over them.
 * 2. With `submitted_fields`, only the validation scopes the body touches are checked, each whole, as
 *    `listNamesToCheck` lists them. A field outside them blocks nothing.
 * 3. The blocks, the media, the relationships and the unique values are checked as `findWriteErrors`
 *    lists them. A media value or a relationship the body leaves out is not checked.
 *
 * In `report` mode it returns every problem. Otherwise it returns no errors or throws.
 *
 * @throws `INVALID_DATA` with a line per problem of the shape, or `DUPLICATE_ERROR` with a line per
 * taken value, unless in `report` mode.
 */
export const validateCmsDocumentStep = createStep(
  "validate-cms-document",
  async (input: ValidateCmsDocumentInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const { errors, takenErrors } = findWriteErrors(registry, collection, input)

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
