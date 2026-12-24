import { Fragment, type ReactNode } from "react"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { LayoutCollapsible } from "../layout-collapsible"
import { useNoPartState } from "../hooks/use-no-part-state"
import { LayoutGroup } from "../layout-group"
import { LayoutPartHint } from "../layout-part-hint"
import { LayoutRow } from "../layout-row"
import { LayoutTabs } from "../layout-tabs"
import { listComponentItems } from "../utils/list-component-items"
import type {
  LayoutComponentConfig,
  LayoutItemConfig,
} from "../types/layout-config"
import type { KeyedItem } from "../types/keyed-item"
import type { LayoutPartStateHook } from "../types/layout-part"
import { LayoutNodeType } from "../../../../../shared/layout/constants/layout-node-type"

type FormLayoutProps<
  TItem extends { name: string },
  TValues extends FieldValues,
> = {
  form: UseFormReturn<TValues>
  /** The form path the items sit under, where tabs and collapsibles count their errors. */
  basePath: string
  /** The layout, pruned to what the form shows. */
  layout: LayoutItemConfig[]
  /** What the form shows, each found in the layout by its `name`. */
  items: TItem[]
  /** Renders an item; the form keeps what belongs to its items. */
  renderItem: (item: TItem) => ReactNode
  /** Renders a component node with the items it edits, in its order, as the form resolves its component. */
  renderComponent: (
    node: LayoutComponentConfig,
    items: KeyedItem<TItem>[]
  ) => ReactNode
  /**
   * The form's hook that describes a tab, a collapsible or a group, the same one on every render. Left
   * out, no part shows a hint or a mark.
   */
  usePartState?: LayoutPartStateHook
}

/**
 * Renders a form section's layout: each item through the form's `renderItem`, a group under its label, a
 * row side by side, a collapsible under a header that opens and closes it, tabs one at a time, and a
 * component node through the form's `renderComponent`. It adds no wrapper, so the section sets the
 * spacing between its items.
 *
 * @param props - The form, the path its items sit under, the layout and the form's items. Then how the form
 * renders one and a component node, and the hook that describes a part.
 */
export const FormLayout = <
  TItem extends { name: string },
  TValues extends FieldValues,
>({
  form,
  basePath,
  layout,
  items,
  renderItem,
  renderComponent,
  usePartState = useNoPartState,
}: FormLayoutProps<TItem, TValues>) => {
  /**
   * Renders the item of a name, or nothing when the form holds no item of it.
   *
   * @param itemName - The item's name in the layout.
   */
  const renderNamedItem = (itemName: string) => {
    const item = items.find((candidate) => candidate.name === itemName)

    return item ? <Fragment key={itemName}>{renderItem(item)}</Fragment> : null
  }

  /**
   * Renders the layout a node holds, with the same form, items and renderer.
   *
   * @param nested - The node's layout.
   */
  const renderLayout = (nested: LayoutItemConfig[]) => (
    <FormLayout
      form={form}
      basePath={basePath}
      layout={nested}
      items={items}
      renderItem={renderItem}
      renderComponent={renderComponent}
      usePartState={usePartState}
    />
  )

  /**
   * Renders a component node through the form's renderer, with the items it edits under their keys.
   *
   * @param node - The node.
   * @param index - Its place in the layout, for its key.
   */
  const renderNode = (node: LayoutComponentConfig, index: number) => {
    const nodeItems = listComponentItems(node).flatMap(
      ({ key, name: itemName }) =>
        items
          .filter((candidate) => candidate.name === itemName)
          .map((item) => ({ key, item }))
    )

    return (
      <Fragment key={`component-${index}`}>
        {renderComponent(node, nodeItems)}
      </Fragment>
    )
  }

  return (
    <>
      {layout.map((layoutItem, index) => {
        if (typeof layoutItem === "string") {
          return renderNamedItem(layoutItem)
        }

        switch (layoutItem.type) {
          case LayoutNodeType.ROW:
            return (
              <LayoutRow key={`row-${index}`}>
                {layoutItem.fields.map(renderNamedItem)}
              </LayoutRow>
            )
          case LayoutNodeType.GROUP:
            return (
              <LayoutGroup
                key={`group-${index}`}
                label={layoutItem.label}
                description={layoutItem.description}
                hint={
                  <LayoutPartHint
                    part={layoutItem}
                    usePartState={usePartState}
                  />
                }
              >
                {renderLayout(layoutItem.fields)}
              </LayoutGroup>
            )
          case LayoutNodeType.COLLAPSIBLE:
            return (
              <LayoutCollapsible
                key={`collapsible-${index}`}
                form={form}
                basePath={basePath}
                collapsible={layoutItem}
                usePartState={usePartState}
              >
                {renderLayout(layoutItem.fields)}
              </LayoutCollapsible>
            )
          case LayoutNodeType.COMPONENT:
            return renderNode(layoutItem, index)
          case LayoutNodeType.TABS:
            return (
              <LayoutTabs
                key={`tabs-${index}`}
                form={form}
                basePath={basePath}
                tabs={layoutItem.tabs}
                usePartState={usePartState}
                renderContent={(tab) => renderLayout(tab.fields)}
              />
            )
        }
      })}
    </>
  )
}
