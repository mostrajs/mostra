import { Tabs } from "@medusajs/ui"
import { useMemo } from "react"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { useLayoutErrorCount } from "../../hooks/use-layout-error-count"
import { LayoutErrorBadge } from "../../layout-error-badge"
import { LayoutPartMark } from "../../layout-part-mark"
import type { LayoutTabConfig } from "../../../../shared/layout/types/layout-config"
import type { LayoutPartStateHook } from "../../../../shared/layout/types/layout-part"
import { listLayoutNames } from "../../../../shared/layout/list-layout-names"

type LayoutTabTriggerProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the tab's items sit under. */
  basePath: string
  /** The tab's value among its tabs. */
  value: string
  tab: LayoutTabConfig
  /** The form's hook that describes the tab. */
  usePartState: LayoutPartStateHook
}

/**
 * Shows a tab's label in its tabs' list, with how many errors its items hold or, without errors, the
 * mark of an incomplete part.
 *
 * @param props - The form, the path the tab's items sit under, the tab's value, the tab and the hook that
 * describes it.
 */
export const LayoutTabTrigger = <TValues extends FieldValues>({
  form,
  basePath,
  value,
  tab,
  usePartState,
}: LayoutTabTriggerProps<TValues>) => {
  const itemNames = useMemo(() => listLayoutNames(tab.fields), [tab])
  const errorCount = useLayoutErrorCount(form, basePath, itemNames)

  return (
    <Tabs.Trigger value={value}>
      <span className="flex items-center gap-x-2">
        {tab.label}
        {errorCount ? (
          <LayoutErrorBadge count={errorCount} />
        ) : (
          <LayoutPartMark part={tab} usePartState={usePartState} />
        )}
      </span>
    </Tabs.Trigger>
  )
}
