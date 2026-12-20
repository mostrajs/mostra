import type {
  Context,
  Logger,
  MedusaContainer,
} from "@medusajs/framework/types"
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
import type { Config } from "../../lib/config/types/config"
import type { RegistryCollection } from "../../lib/collection/types/collection"
import type { AbstractMediaProvider } from "../../lib/media-provider/abstract-media-provider"
import { prepareRegistry } from "../../lib/registry/definition/prepare-registry"
import type { Registry } from "../../lib/registry/types/registry"
import { LOG_PREFIX } from "../../shared/message/constants/log-prefix"

/** What the module's container gives the service. */
type InjectedDependencies = {
  logger: Logger
}

/** The registry the service built, or the error its config gave, kept for the life of the service. */
type BuiltRegistry = { registry: Registry } | { error: Error }

/** A new version of a document; its number and `latest` are the service's to set. */
export type CreateCmsVersionInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The whole document as a write body. */
  snapshot: Record<string, unknown>
  status: "draft" | "published"
  /** The fields whose value differs from the previous version. */
  changed_fields: string[]
  /** What made the version, for the history. */
  change_type: CmsVersionChangeType
  /** With a `restore`, the number of the version brought back. */
  restored_from?: number | null
  /** The admin user who saved it. */
  created_by?: string | null
}

/**
 * Holds the config the project passes to the plugin, the registry built from it, and the versions of
 * its documents.
 */
export default class CmsModuleService extends MedusaService({
  MostraCmsVersion,
}) {
  protected readonly config_?: Config
  protected readonly logger_: Logger
  protected registry_?: BuiltRegistry

  /**
   * Keeps the plugin options and the logger.
   *
   * @param dependencies - The module's container, passed on to the generated methods.
   * @param options - The plugin options.
   */
  constructor(dependencies: InjectedDependencies, options?: CmsModuleOptions) {
    super(...arguments)
    this.logger_ = dependencies.logger
    this.config_ = options?.config
  }

  /**
   * Returns the project's CMS config.
   *
   * @returns The config, or `undefined` when the plugin was registered without one.
   */
  // eslint-disable-next-line @medusajs/service-methods-must-be-async -- an in-memory read of the plugin's options
  getConfig(): Config | undefined {
    return this.config_
  }

  /**
   * Returns the registry, built on the first call and kept for the life of the service. A failure is
   * kept too, logged once, so every CMS route answers with the same message. The registry is built
   * before the first `await`, so two calls at once build it once.
   *
   * @returns The registry.
   * @throws The kept error: `UNEXPECTED_STATE` without a config, or the config's own error.
   */
  async getRegistry(): Promise<Registry> {
    this.registry_ ??= this.buildRegistry_()

    if ("error" in this.registry_) {
      throw this.registry_.error
    }

    return this.registry_.registry
  }

  /**
   * Returns the registry and one of its collections.
   *
   * @param slug - The collection's slug, as in the URL.
   * @returns The registry and the collection.
   * @throws `NOT_FOUND` for an unknown slug, or the registry's error when the config is invalid.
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
   * @throws `NOT_ALLOWED` when the config names no media provider, or the registry's error when the
   * config is invalid.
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
   * Builds the registry from the config, and logs the error when the config gives one.
   *
   * @returns The registry, or the error.
   */
  protected buildRegistry_(): BuiltRegistry {
    try {
      if (!this.config_) {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          "The CMS plugin was registered without a config"
        )
      }

      return { registry: prepareRegistry(this.config_) }
    } catch (error) {
      this.logger_.error(`${LOG_PREFIX} ${(error as Error).message}`)

      return { error: error as Error }
    }
  }

  /**
   * Records a new version of a document as its latest, in one transaction of the module.
   *
   * It takes `latest` from the document's current version and numbers the new one after the highest
   * number the document has used, deleted versions included: a version made latest again moves the
   * flag back, and a number is never given twice. Two calls at once for one document pass the same
   * read, and the unique indexes on `latest` and on the number refuse the second.
   *
   * @param input - The version to record.
   * @param sharedContext - The context the caller runs in.
   * @returns The new version.
   */
  @InjectManager()
  async createCmsVersion(
    input: CreateCmsVersionInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    return await this.createCmsVersion_(input, sharedContext)
  }

  /**
   * Takes `latest` from the document's current version and records the new one, in one transaction.
   *
   * @param input - The version to record.
   * @param sharedContext - The transaction it runs in, opened here when the caller passes none.
   * @returns The new version.
   */
  @InjectTransactionManager()
  protected async createCmsVersion_(
    input: CreateCmsVersionInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    const document = {
      collection: input.collection,
      document_id: input.document_id,
    }
    const [highest] = await this.listMostraCmsVersions(
      document,
      {
        select: ["version"],
        order: { version: "DESC" },
        take: 1,
        withDeleted: true,
      },
      sharedContext
    )

    await this.updateMostraCmsVersions(
      { selector: { ...document, latest: true }, data: { latest: false } },
      sharedContext
    )
    // MikroORM writes inserts before updates when the transaction flushes, which would put two latest
    // versions in the unique index; flushing here writes the old one's update first.
    await (
      sharedContext.transactionManager as { flush: () => Promise<void> }
    ).flush()

    return await this.createMostraCmsVersions(
      { ...input, version: (highest?.version ?? 0) + 1, latest: true },
      sharedContext
    )
  }
}
