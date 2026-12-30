import { Text } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import type {
  LayoutPart,
  LayoutPartStateHook,
} from "../../../shared/layout/types/layout-part"

type LayoutPartHintProps = {
  part: LayoutPart
  /** The form's hook that describes the part. */
  usePartState: LayoutPartStateHook
}

/**
 * Names the items a part needs once anything in it is filled in, or shows nothing when it needs none.
 *
 * @param props - The part and the hook that describes it.
 */
export const LayoutPartHint = ({ part, usePartState }: LayoutPartHintProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const labels = usePartState(part)?.requiredLabels ?? []

  return labels.length ? (
    <Text size="small" leading="compact" className="text-ui-fg-subtle">
      {t("layout.requiredTogether", { fields: labels.join(", ") })}
    </Text>
  ) : null
}
