import type {
  CustomFieldComponent,
  CustomFieldProps,
} from "../../admin/components/manager-form-fields/types/custom-field"

/**
 * What the Admin hands a field component: the values and configs of the fields it edits, each under its
 * key - the field's name, or the component's own key a layout node maps to it - nothing else of the form.
 * `TKey` names the keys the component reads, so a typo fails the typecheck. A save checks each value
 * `onChange` writes by its field's type, and the CMS disables the inputs while it saves or publishes.
 */
export type FieldComponentProps<TKey extends string = string> =
  CustomFieldProps<TKey>

/**
 * A React component of the host's Admin that edits one field or several, attached by a layout node: for
 * one field the CMS draws its label, description and error around it, for several the component draws
 * every input, label and error of its fields itself.
 */
export type FieldComponent<TKey extends string = string> =
  CustomFieldComponent<TKey>

/**
 * A field component loaded when a form first shows its layout node: `load` resolves to a module with
 * the component as its default export, as `React.lazy` takes it.
 */
export type FieldComponentLoader = {
  load: () => Promise<{ default: AnyFieldComponent }>
}

/**
 * A field component of any keys, as the registry holds it: a component typed for its own keys, such as
 * `FieldComponent<"product_id">`, fits no narrower type, as its props are read where it is called.
 */
export type AnyFieldComponent = FieldComponent<any>
