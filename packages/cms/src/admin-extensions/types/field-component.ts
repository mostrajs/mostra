import type { ReactNode, RefCallback } from "react"
import type { FieldRequired } from "../../shared/field/constants/field-required"

/**
 * What the Admin hands a field component: the values and configs of the fields it edits, each under its
 * key - the field's name, or the component's own key a layout node maps to it - nothing else of the form.
 * `TKey` names the keys the component reads, so a typo fails the typecheck.
 */
export type FieldComponentProps<TKey extends string = string> = {
  /** Each field's stored value, as its type holds it: a text, a list of texts, a number... */
  values: Record<TKey, unknown>
  /** Writes one of its fields; a save checks the value by that field's type. */
  onChange: (key: TKey, value: unknown) => void
  onBlur: (key: TKey) => void
  /** Each field's config. */
  fieldConfigs: Record<
    TKey,
    {
      label: string
      /** When the field must be filled: at every save, or at a publish; left out for an optional field. */
      required?: FieldRequired
      options?: { value: string; label: string }[]
      multiple?: boolean
      max?: number
    }
  >
  /** Each field's error message; the CMS also draws it around a node of one field. */
  errors: Record<TKey, string | undefined>
  /**
   * Spread on each field's main input: the label, the hint and the error point at it, and a failed save
   * focuses it.
   */
  inputProps: Record<
    TKey,
    {
      id?: string
      /** The field's name in the form. */
      name: string
      "aria-describedby"?: string
      "aria-invalid"?: boolean
      ref: RefCallback<HTMLElement>
    }
  >
  /**
   * Whether to draw the inputs disabled: the CMS disabled a field of the component, or the form is locked
   * while it is saved or published.
   */
  disabled: boolean
}

/**
 * A React component of the host's Admin that edits one field or several, attached by a layout node: for
 * one field the CMS draws its label, description and error around it, for several the component draws
 * every input, label and error of its fields itself.
 */
export type FieldComponent<TKey extends string = string> = (
  props: FieldComponentProps<TKey>
) => ReactNode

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
