import { Badge } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"
import type {
  LayoutPart,
  LayoutPartStateHook,
} from "../../../shared/layout/types/layout-part"

type LayoutPartMarkProps = {
  part: LayoutPart
  /** The form's hook that describes the part. */
  usePartState: LayoutPartStateHook
}

/**
 * Marks a part as incomplete while something in it is filled in and an item it needs is not.
 *
 * @param props - The part and the hook that describes it.
 */
export const LayoutPartMark = ({ part, usePartState }: LayoutPartMarkProps) => {
  const { t } = useManagerFormFieldsTranslation()

  return usePartState(part)?.isIncomplete ? (
    <Badge size="2xsmall" color="orange">
      {t("layout.incomplete")}
    </Badge>
  ) : null
}
