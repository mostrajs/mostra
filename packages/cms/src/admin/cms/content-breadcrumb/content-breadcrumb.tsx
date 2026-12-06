import { useAdminTranslation } from "../../hooks/use-admin-translation"

/**
 * Names the Content page in the breadcrumbs, in the Admin's language.
 */
export const ContentBreadcrumb = () => {
  const { t } = useAdminTranslation()

  return <>{t("label")}</>
}
