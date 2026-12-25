import { MedusaService } from "@medusajs/framework/utils"
import { prepareReadArguments } from "./prepare-read-arguments"
import type { ReadConfig, ReadFilters } from "./types/read-arguments"
import { listReadMethodNames } from "./utils/list-read-method-names"

/** A generated `list` or `listAndCount` method, as it sits on the prototype. */
type ReadMethod = (
  this: unknown,
  filters?: ReadFilters,
  config?: ReadConfig,
  sharedContext?: unknown
) => Promise<unknown>

/**
 * Builds the subclass of `MedusaService`'s class that `MostraService` returns, each generated `list` and
 * `listAndCount` method replaced by one that prepares its arguments first.
 *
 * @param models - The module's models.
 * @returns The class.
 */
const buildMostraService = (models: Parameters<typeof MedusaService>[0]) => {
  const BaseService = MedusaService(models)

  class MostraModuleService extends BaseService {}

  const basePrototype = BaseService.prototype as unknown as Record<
    string,
    ReadMethod
  >
  const prototype = MostraModuleService.prototype as unknown as Record<
    string,
    ReadMethod
  >

  for (const name of listReadMethodNames(basePrototype)) {
    const generatedMethod = basePrototype[name]

    prototype[name] = function (filters, config, sharedContext) {
      const readArguments = prepareReadArguments(filters, config)

      return generatedMethod.call(
        this,
        readArguments.filters,
        readArguments.config,
        sharedContext
      )
    }
  }

  return MostraModuleService
}

/**
 * Builds the base class of a host's module service in place of `MedusaService`: it takes the same models
 * and returns a subclass of `MedusaService`'s class, with the same generated methods and types.
 *
 * Each generated `list` and `listAndCount` method, of every model, takes the plugin's part of a Query
 * context out of its filters and adds its conditions to the read's `populateWhere`, then calls the
 * generated method. So a store read leaves out a draft related document in the same query. A read without
 * that part, such as the Admin's, a write's or the host's own, reaches the generated method as it is.
 *
 * @example
 * class BlogModuleService extends MostraService({ Post, Tag, Category }) {}
 */
export const MostraService =
  buildMostraService as unknown as typeof MedusaService
