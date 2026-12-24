import { Input, Label, Text } from "@medusajs/ui"
import { Suspense } from "react"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { useFormLock } from "../../hooks/use-form-lock"
import { useManagerFormFieldsTranslation } from "../../hooks/use-manager-form-fields-translation"
import { ExtensionErrorBoundary } from "../../extension-error-boundary"
import { formatStoredValue } from "../../utils/format-stored-value"
import { addLazyComponent } from "../../utils/add-lazy-component"
import {
  buildComponentProps,
  type ComponentFieldBinding,
} from "../../utils/build-component-props"
import { BoundEntries } from "./bound-entries"
import { LayoutGroup } from "../layout-group"
import { LayoutItems } from "../layout-items"
import type {
  CustomFieldComponent,
  CustomFieldLoader,
} from "../../types/custom-field"
import type { LayoutComponentEntry } from "./types/layout-component-entry"

type LayoutComponentProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the items sit under; each item's own name follows it. */
  basePath: string
  /** A header over the component, drawn as a group's; none when left out. */
  label?: string
  description?: string
  /** The items the component edits, in the layout's order. */
  entries: LayoutComponentEntry[]
  /** The component, or with none of it nor a loader, the items' values shown disabled. */
  // A component typed for its own keys fits no narrower type, as its props are read where it is called.
  component?: CustomFieldComponent<any>
  /** The loader of the component, imported when the node is first shown. */
  loadComponent?: CustomFieldLoader
  /** The component's name, shown when none is given and logged when it throws. */
  componentName: string
}

type UnavailableEntriesProps = {
  boundEntries: ComponentFieldBinding[]
  /** Why the component cannot draw its items. */
  message: string
}

/**
 * The items of a component that cannot draw them: each one's stored value disabled under its label, and
 * the reason once. The form keeps the values, so a save sends them unchanged.
 *
 * @param props - The bound entries and the reason.
 */
const UnavailableEntries = ({
  boundEntries,
  message,
}: UnavailableEntriesProps) => (
  <LayoutItems>
    {boundEntries.map(({ key, config, field, controlAttributes }) => (
      <div key={key} className="flex flex-col gap-y-2">
        <Label size="small" weight="plus" htmlFor={controlAttributes.id}>
          {config.label}
        </Label>
        <Input
          id={controlAttributes.id}
          ref={field.ref}
          name={field.name}
          value={formatStoredValue(field.value)}
          disabled
          readOnly
        />
      </div>
    ))}
    <Text size="small" leading="compact" className="text-ui-fg-subtle">
      {message}
    </Text>
  </LayoutItems>
)

/**
 * A component node of several items. It binds each item to the form and hands the component their values,
 * handlers, configs, errors and input props under their keys. The component draws every input, label and
 * error. Under the node's label when it has one, as a group. Each item's stored value shows disabled with the
 * reason while a loader imports the component. The same happens with no loader, or one that throws or fails
 * to load. The component gets `disabled` while the form is locked.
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
  const { t } = useManagerFormFieldsTranslation()
  const isLocked = useFormLock()
  const NodeComponent =
    component ?? (loadComponent && addLazyComponent(loadComponent))

  const content = (
    <BoundEntries
      form={form}
      basePath={basePath}
      entries={entries}
      boundEntries={[]}
      render={(boundEntries) =>
        NodeComponent ? (
          <ExtensionErrorBoundary
            key={componentName}
            extensionName={componentName}
            fallback={
              <UnavailableEntries
                boundEntries={boundEntries}
                message={t("custom.failed")}
              />
            }
          >
            <Suspense
              fallback={
                <UnavailableEntries
                  boundEntries={boundEntries}
                  message={t("custom.loading")}
                />
              }
            >
              <NodeComponent
                {...buildComponentProps(boundEntries)}
                {...(isLocked && { disabled: true })}
              />
            </Suspense>
          </ExtensionErrorBoundary>
        ) : (
          <UnavailableEntries
            boundEntries={boundEntries}
            message={t("custom.unavailable", {
              name: componentName,
            })}
          />
        )
      }
    />
  )

  return label ? (
    <LayoutGroup label={label} description={description}>
      {content}
    </LayoutGroup>
  ) : (
    content
  )
}
