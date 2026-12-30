import { Badge } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"

type LayoutErrorBadgeProps = {
  /** The number of errors. Nothing shows for none. */
  count: number
}

/**
 * Shows how many errors are in a part of a form that may be hidden, such as a collapsible or a tab.
 *
 * @param props - The number of errors.
 */
export const LayoutErrorBadge = ({ count }: LayoutErrorBadgeProps) => {
  const { t } = useManagerFormFieldsTranslation()

  return count ? (
    <Badge
      size="2xsmall"
      color="red"
      aria-label={t("layout.errorCount", { count })}
    >
      {count}
    </Badge>
  ) : null
}
