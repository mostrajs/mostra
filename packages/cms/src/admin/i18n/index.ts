import { formFieldsResources } from "@mostrajs/admin-ui/i18n"
import { MANAGER_FORM_FIELDS_I18N_NS } from "@mostrajs/admin-ui/shared"
import richTextFieldEn from "../components/manager-form-fields/i18n/json/en.json"
import richTextFieldPl from "../components/manager-form-fields/i18n/json/pl.json"
import { CMS_I18N_NS } from "../../shared/i18n/constants/i18n-namespaces"
import en from "./json/en.json"
import pl from "./json/pl.json"

// The rich text field is the CMS's own, and its texts are in the toolkit's namespace.
export default {
  en: {
    [CMS_I18N_NS]: en,
    [MANAGER_FORM_FIELDS_I18N_NS]: {
      ...formFieldsResources.en,
      ...richTextFieldEn,
    },
  },
  pl: {
    [CMS_I18N_NS]: pl,
    [MANAGER_FORM_FIELDS_I18N_NS]: {
      ...formFieldsResources.pl,
      ...richTextFieldPl,
    },
  },
}
