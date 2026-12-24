import type { FieldValues, UseFormReturn } from "react-hook-form"
import {
  findFieldComponent,
  findFieldComponentLoader,
} from "../../../../admin-extensions/registry"
import type { Field } from "../../../../lib/field/admin-shared"
import {
  type KeyedItem,
  type LayoutComponentConfig,
  LayoutComponent,
  ManagerFormField,
  ManagerFormFieldType,
} from "../../../components/manager-form-fields"
import { buildFieldConfig } from "../field/utils/build-field-config"

type ComponentNodeProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the node's fields sit under: the document's, or a block's. */
  basePath: string
  node: LayoutComponentConfig
  /** The fields the node edits, each under the key its component reads it under, in the node's order. */
  fields: KeyedItem<Field>[]
}

/**
 * Renders a component node of a document's or a block's layout with the component, or the loader, the
 * host registered under its name. A node of one field looks like the field: `ManagerFormField` draws its
 * label, description and error around the component. A node of several fields renders through
 * `LayoutComponent`, which lets the component draw every input, label and error.
 *
 * @param props - The form, the path, the node and its fields.
 */
export const ComponentNode = <TValues extends FieldValues>({
  form,
  basePath,
  node,
  fields,
}: ComponentNodeProps<TValues>) => {
  const componentProps = {
    component: findFieldComponent(node.component),
    loadComponent: findFieldComponentLoader(node.component)?.load,
    componentName: node.component,
  }

  if (fields.length === 1) {
    const [{ key, item: field }] = fields

    return (
      <ManagerFormField
        form={form}
        basePath={basePath}
        config={{
          ...buildFieldConfig(field),
          ...componentProps,
          type: ManagerFormFieldType.CUSTOM,
          componentKey: key,
        }}
      />
    )
  }

  return (
    <LayoutComponent
      form={form}
      basePath={basePath}
      label={node.label}
      description={node.description}
      entries={fields.map(({ key, item: field }) => ({
        key,
        config: buildFieldConfig(field),
      }))}
      {...componentProps}
    />
  )
}
