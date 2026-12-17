import {
  ContainerRegistrationKeys,
  deepEqualObj,
} from "@medusajs/framework/utils"
import type { Logger } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryArea } from "../../../lib/area/types/area"
import { buildDocumentShape } from "../../../lib/document/blocks/build-document-shape"
import { mapDocumentBlocks } from "../../../lib/document/blocks/map-document-blocks"
import { normalizeRichText } from "../../../lib/document/rich-text/normalize-rich-text"
import type { RegistryCollection } from "../../../lib/collection/types/collection"
import type { RegistryField } from "../../../lib/field/types/field"
import { isRichTextField } from "../../../lib/field/utils/is-rich-text-field"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import type { SubmittedBlock } from "../../../lib/document/types/document-write"
import type { Registry } from "../../../lib/registry/types/registry"
import type { CmsVersionSnapshot } from "../types/version-snapshot"

export type PrepareCmsVersionSnapshotInput = {
  /** The collection's slug. */
  collection: string
  /**
   * The document the version records: a body over the stored document, the rows as read after a
   * publish, or a restored snapshot. Before a publish, the snapshot to publish.
   */
  document: Record<string, unknown>
  /**
   * What the version is compared with: the latest version's snapshot, or the stored document when there
   * is no version yet; with none, nothing counts as changed.
   */
  previous?: Record<string, unknown> | null
  /** A restored snapshot, whose keys the config no longer holds are logged as left out. */
  restored?: boolean
}

/**
 * Turns a value into what JSON stores, so a date read as a `Date` and one restored as text compare
 * equal.
 *
 * @param value - The value.
 * @returns The value after a JSON round trip, `null` for nothing.
 */
const normalizeStoredValue = (value: unknown): unknown =>
  value === undefined ? null : JSON.parse(JSON.stringify(value))

/**
 * Turns a field's value into what a version stores: a `richtext` value as its document, whether a body
 * sent it or a row holds its JSON, and `null` for one without text, so both compare equal.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns The value as JSON stores it.
 */
const normalizeSnapshotValue = (
  field: RegistryField,
  value: unknown
): unknown =>
  normalizeStoredValue(
    isRichTextField(field) ? normalizeRichText(value) : value
  )

/**
 * Picks the values of the fields a document or a block has, each as a version stores it.
 *
 * @param fields - The editable fields.
 * @param holder - The document or the block.
 * @returns The values, without a field it does not have.
 */
const pickFieldValues = (
  fields: RegistryField[],
  holder: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in holder)
      .map((field) => [
        field.name,
        normalizeSnapshotValue(field, holder[field.name]),
      ])
  )

/**
 * Turns a block into what a version stores: as a write body holds it, with its id when it has one, its
 * type, the values of its type's editable fields and its areas, already turned. A block of a type
 * its area does not allow keeps its id and type only, as a body may send it.
 *
 * @param registry - The resolved registry.
 * @param block - The block, as a read returns it, a body holds it or a snapshot stored it.
 * @param area - The area that holds it.
 * @returns The block as JSON stores it.
 */
const buildBlockSnapshot = (
  registry: Registry,
  block: Record<string, unknown>,
  area: RegistryArea
): Record<string, unknown> => {
  const { id, mostra_block_type } = block as SubmittedBlock
  const identity =
    id === undefined ? { mostra_block_type } : { id, mostra_block_type }
  const type = registry.blocks[mostra_block_type]

  if (!type || !area.blocks.includes(mostra_block_type)) {
    return identity
  }

  const values = pickFieldValues(type.fields, block)
  const snapshot: Record<string, unknown> = { ...identity, ...values }

  for (const { name } of type.areas) {
    if (Array.isArray(block[name])) {
      snapshot[name] = block[name]
    }
  }

  return snapshot
}

/**
 * Lists the fields and the areas whose value in the snapshot differs from the previous version. The order of
 * an object's keys does not count, and an area left out counts as an empty one.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param snapshot - The new snapshot.
 * @param previous - The previous version's snapshot, or the stored document.
 * @returns The names, the fields first.
 */
const listChangedNames = (
  registry: Registry,
  collection: RegistryCollection,
  snapshot: Record<string, unknown>,
  previous: Record<string, unknown>
): string[] => {
  const previousAreas = mapDocumentBlocks(
    buildDocumentShape(registry, collection),
    previous,
    (block, { area }) => buildBlockSnapshot(registry, block, area)
  )
  const changedFields = collection.fields.filter((field) => {
    const value = snapshot[field.name] ?? null
    const previousValue = normalizeSnapshotValue(field, previous[field.name])

    return !deepEqualObj(value, previousValue)
  })
  const changedAreas = collection.areas.filter(({ name }) => {
    const blocks = snapshot[name] ?? []
    const previousBlocks = previousAreas[name] ?? []

    return !deepEqualObj(blocks, previousBlocks)
  })

  return [...changedFields, ...changedAreas].map(({ name }) => name)
}

/**
 * Reports to the log what a restored snapshot loses to the current config, a line for the keys and one for the
 * blocks.
 *
 * @param logger - The logger.
 * @param collection - The document's collection.
 * @param document - The restored snapshot.
 * @param leftOutBlocks - The blocks left out, each with its path and type.
 */
const reportLeftOut = (
  logger: Logger,
  { slug, fields, areas }: RegistryCollection,
  document: Record<string, unknown>,
  leftOutBlocks: string[]
): void => {
  const names = new Set([...fields, ...areas].map(({ name }) => name))
  const leftOutKeys = Object.keys(document).filter((key) => !names.has(key))

  if (leftOutKeys.length) {
    logger.warn(
      `${LOG_PREFIX} A restored version of "${slug}" left out ${leftOutKeys.join(", ")}, no longer in the config`
    )
  }

  if (leftOutBlocks.length) {
    logger.warn(
      `${LOG_PREFIX} A restored version of "${slug}" left out the blocks ${leftOutBlocks.join(", ")}, whose type their area no longer allows`
    )
  }
}

/**
 * Builds the snapshot a version stores and the fields and areas it changed.
 *
 * The snapshot keeps the collection's fields only, every other column left out, and each area the
 * document holds, its blocks at any depth as `buildBlockSnapshot` keeps them, so a version holds what a
 * write body may hold. So a snapshot recorded under an earlier config loses the fields and the areas the
 * config no longer has, in its blocks too, and a block of a type its area no longer allows keeps its id and
 * type. A restored snapshot is filtered through the current config the same way: the
 * keys it loses - a column no longer configured - and the blocks, at any depth, of a type their area no
 * longer allows are left out, each kind logged once at `warn`. Values are compared as JSON stores them,
 * whatever the order of their keys, which a `jsonb` snapshot does not keep, an area left out as an empty
 * one, so a change deep in a block's area counts its top area. A `richtext` value is stored and compared
 * as its document, `previous` being a snapshot or a row holding its JSON.
 */
export const prepareCmsVersionSnapshotStep = createStep(
  "prepare-cms-version-snapshot",
  async (input: PrepareCmsVersionSnapshotInput, { container }) => {
    const registry = getRegistry(container)
    const { collection } = getCollection(container, input.collection)
    const leftOutBlocks: string[] = []
    const mapped = mapDocumentBlocks(
      buildDocumentShape(registry, collection),
      input.document,
      (block, { path, area }) => {
        if (
          input.restored &&
          !area.blocks.includes(block.mostra_block_type as string)
        ) {
          leftOutBlocks.push(`${path} (${block.mostra_block_type})`)
          return null
        }

        return buildBlockSnapshot(registry, block, area)
      }
    )
    const snapshot = pickFieldValues(collection.fields, input.document)

    for (const { name } of collection.areas) {
      if (name in input.document) {
        snapshot[name] = mapped[name] ?? []
      }
    }

    if (input.restored) {
      reportLeftOut(
        container.resolve(ContainerRegistrationKeys.LOGGER),
        collection,
        input.document,
        leftOutBlocks
      )
    }

    return new StepResponse<CmsVersionSnapshot>({
      snapshot,
      changed_fields: input.previous
        ? listChangedNames(registry, collection, snapshot, input.previous)
        : [],
    })
  }
)
