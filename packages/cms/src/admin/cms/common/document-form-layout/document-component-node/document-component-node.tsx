import type { Field } from "../../../../../lib/field/admin-shared"
import type {
  KeyedItem,
  LayoutComponentConfig,
} from "../../../../components/manager-form-fields"
import { ComponentNode } from "../../component-node"
import { useDocumentForm } from "../../document-form-provider"
import { useScopedFields } from "../../hooks/use-scoped-fields"

type DocumentComponentNodeProps = {
  node: LayoutComponentConfig
  /** The fields the node edits, each under the key its component reads it under, in the node's order. */
  fields: KeyedItem<Field>[]
}

/**
 * Renders a component node of a document's layout through `ComponentNode`. Each field is required as it is
 * now, so a host's component reads the same as a field's label shows.
 *
 * @param props - The node and its fields.
 */
export const DocumentComponentNode = ({
  node,
  fields,
}: DocumentComponentNodeProps) => {
  const { form } = useDocumentForm()
  const scopedFields = useScopedFields(fields.map(({ item }) => item))

  return (
    <ComponentNode
      form={form}
      basePath="document"
      node={node}
      fields={fields.map(({ key }, index) => ({
        key,
        item: scopedFields[index],
      }))}
    />
  )
}
