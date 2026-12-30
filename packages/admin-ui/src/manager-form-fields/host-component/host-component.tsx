import { type ReactNode, Suspense } from "react"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import { ExtensionErrorBoundary } from "../extension-error-boundary"
import type {
  CustomFieldComponent,
  CustomFieldLoader,
  CustomFieldProps,
} from "../types/custom-field"
import { addLazyComponent } from "../utils/add-lazy-component"

type HostComponentProps = {
  // A component typed for its own keys fits no narrower type, as its props are read where it is called.
  component?: CustomFieldComponent<any>
  /** The loader of the component, imported when it is first shown. */
  loadComponent?: CustomFieldLoader
  /** The component's name, shown when none is given and logged when it throws. */
  componentName?: string
  /** What the component gets. */
  componentProps: CustomFieldProps
  /** Renders the fields in place of the component, with the reason why it cannot draw them. */
  renderUnavailable: (message: string) => ReactNode
}

/**
 * Draws a host's component of one field or of several: the component given, or the one its loader imports.
 * `renderUnavailable` stands in while a loader imports it, with no component, and when it throws or fails to
 * load. The error boundary is keyed by the component's name, so a failure stays with the component that threw.
 *
 * @param props - The component or its loader, its name, its props, and what stands in for it.
 */
export const HostComponent = ({
  component,
  loadComponent,
  componentName,
  componentProps,
  renderUnavailable,
}: HostComponentProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const ShownComponent =
    component ?? (loadComponent && addLazyComponent(loadComponent))

  if (!ShownComponent) {
    return renderUnavailable(t("custom.unavailable", { name: componentName }))
  }

  return (
    <ExtensionErrorBoundary
      key={componentName}
      extensionName={componentName}
      fallback={renderUnavailable(t("custom.failed"))}
    >
      <Suspense fallback={renderUnavailable(t("custom.loading"))}>
        <ShownComponent {...componentProps} />
      </Suspense>
    </ExtensionErrorBoundary>
  )
}
