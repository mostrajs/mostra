import {
  ContainerRegistrationKeys,
  deepEqualObj,
} from "@medusajs/framework/utils"
import type { Logger } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isAllowedInArea, type RegistryArea } from "../../../lib/area"
import {
  buildDocumentShape,
  mapDocumentBlocks,
  normalizeFieldValue,
  type SubmittedBlock,
} from "../../../lib/document"
import type { RegistryCollection } from "../../../lib/collection"
import type { RegistryField } from "../../../lib/field"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import type { Registry } from "../../../lib/registry"
import type { PrepareCmsVersionSnapshotOutput } from "../types/version-snapshot"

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
 * Brings a value to what JSON stores, so a date read as a `Date` and one restored as text compare equal.
 *
 * @param value - The value.
 * @returns The value after a JSON round trip, `null` for nothing.
 */
const normalizeJsonValue = (value: unknown): unknown =>
  value === undefined ? null : JSON.parse(JSON.stringify(value))

/**
 * Brings a field's value to what a version stores: a `richtext` value as its document, whether a body
 * sent it or a row holds its JSON, and `null` for one without text, so both compare equal.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns The value as JSON stores it.
 */
const normalizeSnapshotValue = (
  field: RegistryField,
  value: unknown
): unknown => normalizeJsonValue(normalizeFieldValue(field, value))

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
  const registryBlock = registry.blocks[mostra_block_type]

  if (!registryBlock || !isAllowedInArea(area, mostra_block_type)) {
    return identity
  }

  const fieldValues = pickFieldValues(registryBlock.fields, block)
  const snapshot: Record<string, unknown> = { ...identity, ...fieldValues }

  for (const { name } of registryBlock.areas) {
    if (Array.isArray(block[name])) {
      snapshot[name] = block[name]
    }
  }

  return snapshot
}

/** A document as a version stores it, and the blocks a restore left out of it. */
type DocumentSnapshot = {
  snapshot: Record<string, unknown>
  /** Each block left out, with its path and type; empty unless the document is restored. */
  leftOutBlocks: string[]
}

/**
 * Builds what a version stores of a document: the collection's fields only, every other column left out,
 * and each area the document holds, its blocks at any depth as `buildBlockSnapshot` keeps them. A
 * restored snapshot also leaves out each block of a type its area no longer allows.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document, a body over the stored one, the rows as read, or a snapshot.
 * @param restored - Whether the document is a restored snapshot.
 * @returns The snapshot and the blocks left out.
 */
const buildDocumentSnapshot = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>,
  restored: boolean
): DocumentSnapshot => {
  const leftOutBlocks: string[] = []
  const blockAreas = mapDocumentBlocks(
    buildDocumentShape(registry, collection),
    document,
    (block, { path, area }) => {
      const type = block.mostra_block_type as string

      if (restored && !isAllowedInArea(area, type)) {
        leftOutBlocks.push(`${path} (${type})`)
        return null
      }

      return buildBlockSnapshot(registry, block, area)
    }
  )
  const snapshot = pickFieldValues(collection.fields, document)

  for (const { name } of collection.areas) {
    if (name in document) {
      snapshot[name] = blockAreas[name] ?? []
    }
  }

  return { snapshot, leftOutBlocks }
}

/**
 * Lists the fields and the areas whose value in the snapshot differs from what it is compared with,
 * built into a snapshot the same way. The order of an object's keys does not count, a field left out
 * counts as `null` and an area left out as an empty one.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param snapshot - The new snapshot.
 * @param previous - The previous version's snapshot, or the stored document; with none, nothing changed.
 * @returns The names, the fields first.
 */
const listChangedNames = (
  registry: Registry,
  collection: RegistryCollection,
  snapshot: Record<string, unknown>,
  previous: Record<string, unknown> | null | undefined
): string[] => {
  if (!previous) {
    return []
  }

  const before = buildDocumentSnapshot(
    registry,
    collection,
    previous,
    false
  ).snapshot
  const changedFields = collection.fields.filter(
    ({ name }) => !deepEqualObj(snapshot[name] ?? null, before[name] ?? null)
  )
  const changedAreas = collection.areas.filter(
    ({ name }) => !deepEqualObj(snapshot[name] ?? [], before[name] ?? [])
  )

  return [...changedFields, ...changedAreas].map(({ name }) => name)
}

/**
 * Lists the keys of a restored snapshot the current config no longer has.
 *
 * @param collection - The document's collection.
 * @param document - The restored snapshot.
 * @returns The keys that are neither a field nor an area.
 */
const listLeftOutKeys = (
  { fields, areas }: RegistryCollection,
  document: Record<string, unknown>
): string[] => {
  const names = new Set([...fields, ...areas].map(({ name }) => name))

  return Object.keys(document).filter((key) => !names.has(key))
}

/**
 * Reports to the log what a restored snapshot loses to the current config, a line for the keys and one
 * for the blocks.
 *
 * @param logger - The logger.
 * @param slug - The collection's slug.
 * @param leftOutKeys - The keys left out.
 * @param leftOutBlocks - The blocks left out, each with its path and type.
 */
const reportLeftOut = (
  logger: Logger,
  slug: string,
  leftOutKeys: string[],
  leftOutBlocks: string[]
): void => {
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
 * Builds the snapshot a version stores, through `buildDocumentSnapshot`, and the fields and areas it
 * changed, through `listChangedNames`. A snapshot recorded under an earlier config loses what the config
 * no longer has. A restored one is filtered the same way, and what it loses is logged once at `warn`.
 * Values are compared as JSON stores them, so a change deep in a block's area counts its top area, and a
 * `richtext` value as its document, `previous` being a snapshot or a row holding its JSON.
 */
export const prepareCmsVersionSnapshotStep = createStep(
  "prepare-cms-version-snapshot",
  async (input: PrepareCmsVersionSnapshotInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const restored = input.restored === true
    const { snapshot, leftOutBlocks } = buildDocumentSnapshot(
      registry,
      collection,
      input.document,
      restored
    )
    const changedFields = listChangedNames(
      registry,
      collection,
      snapshot,
      input.previous
    )

    if (restored) {
      const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
      const leftOutKeys = listLeftOutKeys(collection, input.document)

      reportLeftOut(logger, collection.slug, leftOutKeys, leftOutBlocks)
    }

    return new StepResponse<PrepareCmsVersionSnapshotOutput>({
      snapshot,
      changed_fields: changedFields,
    })
  }
)
