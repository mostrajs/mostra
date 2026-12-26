import { formFieldsResources } from "@mostrajs/admin-ui/i18n"
import { MANAGER_FORM_FIELDS_I18N_NS } from "@mostrajs/admin-ui/shared"
import { CMS_I18N_NS } from "../../shared/i18n/constants/i18n-namespaces"
import en from "./json/en.json"
import pl from "./json/pl.json"

export default {
  en: {
    [CMS_I18N_NS]: en,
    [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.en,
  },
  pl: {
    [CMS_I18N_NS]: pl,
    [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.pl,
  },
}
