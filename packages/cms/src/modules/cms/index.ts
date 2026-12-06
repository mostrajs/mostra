import { Module } from "@medusajs/framework/utils"
import { validateConfigTables } from "./loaders/validate-config-tables"
import CmsModuleService from "./service"

/**
 * The key Medusa registers the module under. The prefix keeps it apart from a `cms` module of the
 * project's own, which would silently take the plugin's place under the same key.
 */
export const CMS_MODULE = "mostra_cms"

export default Module(CMS_MODULE, {
  service: CmsModuleService,
  loaders: [validateConfigTables],
})
