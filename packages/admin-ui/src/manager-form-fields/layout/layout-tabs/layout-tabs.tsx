import { clx, Tabs, Text } from "@medusajs/ui"
import { type ReactNode, useState } from "react"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { LayoutItems } from "../layout-items"
import { LayoutPartHint } from "../layout-part-hint"
import { LayoutTabTrigger } from "./layout-tab-trigger"
import type { LayoutTabConfig } from "../../../shared/layout/types/layout-config"
import type { LayoutPartStateHook } from "../../../shared/layout/types/layout-part"

type LayoutTabsProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the tabs' items sit under. */
  basePath: string
  tabs: LayoutTabConfig[]
  /** The form's hook that describes a tab. */
  usePartState: LayoutPartStateHook
  /** Renders a tab's items; the form keeps what belongs to them. */
  renderContent: (tab: LayoutTabConfig) => ReactNode
}

/**
 * Shows a form's items in tabs, one tab at a time, the first one open. Each tab's label has how many errors
 * its items hold or the mark of an incomplete part. The tab's description and hint are above the items. Every
 * tab stays mounted, hidden while another is open, so what the editor did in it is kept. The open tab is the
 * component's state, so a closed tab hides through `hidden`, a class the dashboard's own styles hold. The
 * Admin's Tailwind never reads a plugin's built bundle. So a class only the plugin uses, such as
 * `data-[state=inactive]:hidden`, is never generated.
 *
 * @param props - The form, the path the items sit under, the tabs, the hook that describes
 * one and how the form renders one.
 */
export const LayoutTabs = <TValues extends FieldValues>({
  form,
  basePath,
  tabs,
  usePartState,
  renderContent,
}: LayoutTabsProps<TValues>) => {
  const [openTabValue, setOpenTabValue] = useState("0")

  return (
    <Tabs value={openTabValue} onValueChange={setOpenTabValue}>
      <Tabs.List>
        {tabs.map((tab, index) => (
          <LayoutTabTrigger
            key={index}
            form={form}
            basePath={basePath}
            value={String(index)}
            tab={tab}
            usePartState={usePartState}
          />
        ))}
      </Tabs.List>
      {tabs.map((tab, index) => (
        <Tabs.Content
          key={index}
          value={String(index)}
          forceMount
          className={clx(
            "flex flex-col gap-y-4 pt-4",
            openTabValue !== String(index) && "hidden"
          )}
        >
          {tab.description ? (
            <div className="flex flex-col gap-y-1">
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {tab.description}
              </Text>
              <LayoutPartHint part={tab} usePartState={usePartState} />
            </div>
          ) : (
            <LayoutPartHint part={tab} usePartState={usePartState} />
          )}
          <LayoutItems>{renderContent(tab)}</LayoutItems>
        </Tabs.Content>
      ))}
    </Tabs>
  )
}
