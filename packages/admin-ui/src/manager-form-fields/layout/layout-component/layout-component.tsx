import type { FieldValues, UseFormReturn } from "react-hook-form"
import { useFormLock } from "../../hooks/use-form-lock"
import { HostComponent } from "../../host-component"
import {
  buildComponentProps,
  type ComponentFieldBinding,
} from "../../utils/build-component-props"
import { BoundEntries } from "./bound-entries"
import { UnavailableEntries } from "./unavailable-entries"
import { LayoutGroup } from "../layout-group"
import type {
  CustomFieldComponent,
  CustomFieldLoader,
} from "../../types/custom-field"
import type { LayoutComponentEntry } from "./types/layout-component-entry"

type LayoutComponentProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the items sit under. Each item's own name follows it. */
  basePath: string
  /** A header over the component, drawn as a group's. None when left out. */
  label?: string
  description?: string
  /** The items the component edits, in the layout's order. */
  entries: LayoutComponentEntry[]
  /** The component. With neither it nor a loader, the items' values show disabled. */
  // A component typed for its own keys fits no narrower type, as its props are read where it is called.
  component?: CustomFieldComponent<any>
  /** The loader of the component, imported when the node is first shown. */
  loadComponent?: CustomFieldLoader
  /** The component's name, shown when none is given and logged when it throws. */
  componentName: string
}

/**
 * A component node of several items. It binds each item to the form and hands the component their values,
 * handlers, configs, errors and input props under their keys. The component draws every input, label and
 * error. A node with a label shows it as a group's header over the component. When the component cannot be
 * drawn, each item's stored value shows disabled, with its error, and the reason. The component gets
 * `disabled` while the form is locked.
 *
 * @param props - The form, the path, the header, the entries, and the component or its loader.
 */
export const LayoutComponent = <TValues extends FieldValues>({
  form,
  basePath,
  label,
  description,
  entries,
  component,
  loadComponent,
  componentName,
}: LayoutComponentProps<TValues>) => {
  const isLocked = useFormLock()

  /**
   * Renders the host's component over the entries.
   *
   * @param boundEntries - The entries, bound to the form.
   * @returns The component.
   */
  const renderComponent = (boundEntries: ComponentFieldBinding[]) => (
    <HostComponent
      component={component}
      loadComponent={loadComponent}
      componentName={componentName}
      componentProps={buildComponentProps(boundEntries, isLocked)}
      renderUnavailable={(message) => (
        <UnavailableEntries boundEntries={boundEntries} message={message} />
      )}
    />
  )

  const content = entries.length ? (
    <BoundEntries
      form={form}
      basePath={basePath}
      entries={entries}
      render={renderComponent}
    />
  ) : (
    renderComponent([])
  )

  return label ? (
    <LayoutGroup label={label} description={description}>
      {content}
    </LayoutGroup>
  ) : (
    content
  )
}
