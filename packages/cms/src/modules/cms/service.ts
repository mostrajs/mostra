import type { Context, MedusaContainer } from "@medusajs/framework/types"
import {
  InjectManager,
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import { MostraCmsVersion } from "./models"
import type { CmsModuleOptions } from "./types/module-options"
import type { CmsVersionChangeType } from "./types/version-change-type"
import type { Config } from "../../lib/config"
import type { RegistryCollection } from "../../lib/collection"
import type { DocumentStatus } from "../../lib/collection"
import type { AbstractMediaProvider } from "../../lib/media-provider"
import type { Registry } from "../../lib/registry"
import { NEWEST_VERSION_FIRST } from "./constants/newest-version-first"

/** What the module's container gives the service. */
type InjectedDependencies = {
  /** The registry the module's loader built from the config. */
  registry: Registry
}

/** A new version of a document; its number and `latest` are the service's to set. */
/** One stream of a document's versions: the base, or one language. */
export type CmsVersionStream = Pick<
  CreateCmsVersionInput,
  "collection" | "document_id" | "locale"
>

/** A move of a stream's `latest` flag: the version that loses it and the one that gets it. */
export type CmsLatestVersionMove = { from: string | null; to: string | null }

export type CreateCmsVersionInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The version's stream: `null` for the base values and the layout of blocks, or a language's code. */
  locale: string | null
  /** The whole document as a write body. */
  snapshot: Record<string, unknown>
  status: DocumentStatus
  /** The fields whose value differs from the previous version. */
  changed_fields: string[]
  /** In a language's draft, the fields the draft changed since it began; empty when left out. */
  draft_fields?: string[]
  /** What made the version, for the history. */
  change_type: CmsVersionChangeType
  /** With a `restore`, the number of the version brought back. */
  restored_from?: number | null
  /** The admin user who saved it. */
  created_by?: string | null
}

/**
 * Holds the config the project passes to the plugin, the registry the module's loader built from it,
 * and the versions of its documents.
 */
export default class CmsModuleService extends MedusaService({
  MostraCmsVersion,
}) {
  protected readonly config_?: Config
  protected readonly registry_: Registry

  /**
   * Keeps the plugin options and the registry the loader built.
   *
   * @param dependencies - The module's container, passed on to the generated methods.
   * @param options - The plugin options.
   */
  constructor(dependencies: InjectedDependencies, options?: CmsModuleOptions) {
    super(...arguments)
    this.registry_ = dependencies.registry
    this.config_ = options?.config
  }

  /**
   * Returns the project's CMS config.
   *
   * @returns The config. A started app always has one: the module's loader stops the start without it.
   */
  // eslint-disable-next-line @medusajs/service-methods-must-be-async -- an in-memory read of the plugin's options
  getConfig(): Config | undefined {
    return this.config_
  }

  /**
   * Returns the registry the module's loader built when Medusa started.
   *
   * @returns The registry.
   */
  async getRegistry(): Promise<Registry> {
    return this.registry_
  }

  /**
   * Returns the registry and one of its collections.
   *
   * @param slug - The collection's slug, as in the URL.
   * @returns The registry and the collection.
   * @throws `NOT_FOUND` for an unknown slug.
   */
  async getCollection(
    slug: string
  ): Promise<{ registry: Registry; collection: RegistryCollection }> {
    const registry = await this.getRegistry()
    const collection = registry.collections[slug]

    if (!collection) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Collection "${slug}" was not found`
      )
    }

    return { registry, collection }
  }

  /**
   * Creates the config's media provider with the caller's container. The registry keeps the class, not
   * an instance: a provider reaches other modules through its container, as a step does, so each caller
   * creates one with its own.
   *
   * @param container - The step's or the request's container.
   * @returns A new provider.
   * @throws `NOT_ALLOWED` when the config names no media provider.
   */
  async buildMediaProvider(
    container: MedusaContainer
  ): Promise<AbstractMediaProvider> {
    const { media } = await this.getRegistry()

    if (!media) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "The CMS config names no media provider"
      )
    }

    return new media.resolve(container, media.options)
  }

  /**
   * Finds the id of a stream's latest live version.
   *
   * @param stream - The document's stream.
   * @returns The id, or `null` for a stream without versions.
   */
  async findLatestVersionId({
    collection,
    document_id,
    locale,
  }: CmsVersionStream): Promise<string | null> {
    // The stream's keys alone, as a caller may pass a whole version input.
    const [latestVersion] = await this.listMostraCmsVersions(
      { collection, document_id, locale, latest: true },
      { select: ["id"], take: 1 }
    )

    return latestVersion?.id ?? null
  }

  /**
   * Moves a stream's `latest` flag: takes it from one version, then gives it to another. Two calls, as
   * the unique index allows one latest version at a time and one call's updates come in no set order.
   * Each call is its own transaction.
   *
   * @param move - The version that loses the flag and the one that gets it; `null` skips that side.
   */
  async updateLatestVersion({ from, to }: CmsLatestVersionMove): Promise<void> {
    if (from) {
      await this.updateMostraCmsVersions({ id: from, latest: false })
    }

    if (to) {
      await this.updateMostraCmsVersions({ id: to, latest: true })
    }
  }

  /**
   * Records a new version of a document as the latest of its stream, in one transaction of the module.
   *
   * It takes `latest` from the stream's current version and numbers the new one after the highest
   * number the stream has used, deleted versions included: a version made latest again moves the
   * flag back, and a number is never given twice. Two calls at once for one stream pass the same
   * read, and the unique indexes on `latest` and on the number refuse the second.
   *
   * @param input - The version to record.
   * @param sharedContext - The context the caller runs in.
   * @returns The new version.
   */
  @InjectManager()
  async createNextCmsVersion(
    input: CreateCmsVersionInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    return await this.createNextCmsVersion_(input, sharedContext)
  }

  /**
   * Takes `latest` from the stream's current version and records the new one, in one transaction.
   *
   * @param input - The version to record.
   * @param sharedContext - The transaction it runs in, opened here when the caller passes none.
   * @returns The new version.
   */
  @InjectTransactionManager()
  protected async createNextCmsVersion_(
    input: CreateCmsVersionInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    const stream = {
      collection: input.collection,
      document_id: input.document_id,
      locale: input.locale,
    }
    const [highest] = await this.listMostraCmsVersions(
      stream,
      {
        select: ["version"],
        order: NEWEST_VERSION_FIRST,
        take: 1,
        withDeleted: true,
      },
      sharedContext
    )

    await this.updateMostraCmsVersions(
      { selector: { ...stream, latest: true }, data: { latest: false } },
      sharedContext
    )
    // MikroORM writes inserts before updates when the transaction flushes, which would put two latest
    // versions in the unique index; flushing here writes the old one's update first.
    await (
      sharedContext.transactionManager as { flush: () => Promise<void> }
    ).flush()

    // Set here, as the model's default fills the row at the flush, after the record is answered.
    return await this.createMostraCmsVersions(
      {
        ...input,
        draft_fields: input.draft_fields ?? [],
        version: (highest?.version ?? 0) + 1,
        latest: true,
      },
      sharedContext
    )
  }
}
