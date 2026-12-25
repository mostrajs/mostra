import { MANAGER_FORM_FIELDS_I18N_NS } from "@mostrajs/admin-ui/shared"
import { CMS_I18N_NS } from "../../../shared/i18n/constants/i18n-namespaces"

/**
 * The namespaces of Medusa's Admin texts and of the plugin's own, where the dashboard's deep merge would
 * put a project's keys over theirs.
 */
export const RESERVED_TRANSLATION_NS = [
  "translation",
  CMS_I18N_NS,
  MANAGER_FORM_FIELDS_I18N_NS,
]
