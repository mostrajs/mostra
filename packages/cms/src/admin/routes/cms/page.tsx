import { defineRouteConfig } from "@medusajs/admin-sdk"
// Registers the plugin's own Admin extensions. Medusa imports every route page when the Admin starts,
// so they exist before any form or table of the CMS looks one up.
import "../../extensions/register-extensions"
import { RouteListTable } from "../../cms/route-list-table"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { ContentBreadcrumb } from "../../cms/content-breadcrumb"
import { MostraIcon } from "../../cms/mostra-icon"

/**
 * The Content page: the list of the Admin's top-level routes.
 */
const ContentPage = () => {
  const { t } = useAdminTranslation()

  return <RouteListTable heading={t("label")} />
}

export const config = defineRouteConfig({
  label: "label",
  icon: MostraIcon,
  // A string literal: Medusa reads it from the file's source, so a constant here is not seen.
  translationNs: "medusa-plugin-cms",
})

export const handle = {
  /**
   * Names the Content page in the breadcrumbs.
   *
   * @returns The breadcrumb.
   */
  breadcrumb: () => <ContentBreadcrumb />,
}

export default ContentPage
