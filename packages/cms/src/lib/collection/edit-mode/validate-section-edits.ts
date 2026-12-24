import {
  buildConfigError,
  type CollectionConfig,
  validateAllowedValue,
} from "../../config"
import { EDIT_MODES } from "../constants/edit-mode"
import { SINGLETON_SECTION_KEY_FORMAT } from "../admin-shared/constants/singleton"

/**
 * Checks how each section of a collection is edited. A list's section names no `edit`. A singleton's names a
 * known one, and no drawer when it has areas. A singleton's section is named by its key in the address of its
 * drawer or page. So the key takes no character an address would encode.
 *
 * @param config - The collection's config, its sections checked.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section that does not fit.
 */
export const validateSectionEdits = (
  config: CollectionConfig,
  path: string
): void => {
  config.admin.sections.forEach(({ key, edit, areas }, index) => {
    const where = `${path}: admin section [${index}]`

    if (!config.singleton) {
      if (edit !== undefined) {
        throw buildConfigError(
          `${where} takes no "edit", as a list's document is edited whole`
        )
      }

      return
    }

    if (!SINGLETON_SECTION_KEY_FORMAT.test(key)) {
      throw buildConfigError(
        `${path}: admin section key "${key}" takes lowercase letters, digits, "_" and "-" only, as it is part of an address`
      )
    }

    validateAllowedValue(edit, EDIT_MODES, `${where}: "edit"`)

    if (edit === "drawer" && areas?.length) {
      throw buildConfigError(
        `${where} has areas, so it takes no "edit" "drawer", as a drawer has no blocks`
      )
    }
  })
}
