import type { Field } from "../../../../lib/field/admin-shared"
import {
  FormLayout,
  type LayoutItemConfig,
} from "../../../components/manager-form-fields"
import { useDocumentForm } from "../document-form-provider"
import { usePartState } from "../hooks/use-part-state"
import { DocumentComponentNode } from "./document-component-node"
import { DocumentField } from "./document-field"

type DocumentFormLayoutProps = {
  /** The fields the layout names, or the fields to render one under another when there is none. */
  fields: Field[]
  /** How a section lays its fields out; the fields one under another when left out. */
  layout?: LayoutItemConfig[]
}

/**
 * Renders a section of a document's fields in its layout, or one under another in their order, each through
 * `DocumentField`. Each part that is a validation scope of its own has its hint and its mark. It sits inside
 * the form's `DocumentFormProvider`.
 *
 * @param props - The fields and their layout.
 */
export const DocumentFormLayout = ({
  fields,
  layout = fields.map(({ name }) => name),
}: DocumentFormLayoutProps) => {
  const { form } = useDocumentForm()

  return (
    <FormLayout
      form={form}
      basePath="document"
      layout={layout}
      items={fields}
      renderItem={(field) => <DocumentField field={field} />}
      renderComponent={(node, nodeFields) => (
        <DocumentComponentNode node={node} fields={nodeFields} />
      )}
      usePartState={usePartState}
    />
  )
}
