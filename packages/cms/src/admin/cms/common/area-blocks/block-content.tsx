import { clx } from "@medusajs/ui"
import { useContext, useMemo } from "react"
import { getBlockPlaceContext } from "../../../../admin-extensions/registry"
import type { RegistryArea } from "../../../../lib/area/admin-shared"
import type { ClientBlock } from "../../../../lib/block/admin-shared"
import {
  FormLayout,
  LayoutHeading,
  ManagerFormField,
  splitFormFieldsBySection,
} from "../../../components/manager-form-fields"
import { ComponentNode } from "../component-node"
import { useDocumentForm } from "../document-form-provider"
import { buildFieldConfig } from "../field/utils/build-field-config"
import { AreaBlocks } from "./area-blocks"

type BlockContentProps = {
  /** The block's form path. */
  path: string
  block: ClientBlock
  /** The area the block sits in. */
  area: RegistryArea<string>
  /** The block's index in it. */
  index: number
}

/**
 * Draws an open block card's content: the fields in no section of the block type, each of its sections
 * under its label and description in the section's layout, then each of its areas under its label,
 * as the blocks of another `AreaBlocks`. A block at the collection's `maxDepth` shows no areas, as
 * the server keeps none past it.
 *
 * It hands the block's place, its parent's with its own area and index added, to the components inside
 * it through the context `useBlockPlace` reads; the place's length is the block's level.
 *
 * @param props - The block's path and type, its area and its index.
 */
export const BlockContent = ({
  path,
  block,
  area,
  index,
}: BlockContentProps) => {
  const { form, collection } = useDocumentForm()
  const BlockPlaceContext = getBlockPlaceContext()
  const parentPlace = useContext(BlockPlaceContext)
  const place = useMemo(
    () => [...(parentPlace ?? []), { area: area.name, index }],
    [parentPlace, area.name, index]
  )
  const { unsectioned, main: sections } = useMemo(
    () => splitFormFieldsBySection(block.fields, block.admin.sections),
    [block]
  )
  const blockAreas = place.length < collection.maxDepth ? block.areas : []

  return (
    <BlockPlaceContext.Provider value={place}>
      {unsectioned.map((field) => (
        <ManagerFormField
          key={field.name}
          form={form}
          basePath={path}
          config={buildFieldConfig(field)}
        />
      ))}
      {sections.map((section, sectionIndex) => (
        <div
          key={section.label}
          // A section that opens the card sits under the card's own line, so it draws none. Counted
          // here, as the dashboard's styles hold no `first:border-t-0`.
          className={clx(
            "flex flex-col gap-y-4",
            (unsectioned.length > 0 || sectionIndex > 0) && "border-t pt-4"
          )}
        >
          <LayoutHeading
            label={section.label}
            description={section.description}
          />
          <FormLayout
            form={form}
            basePath={path}
            layout={section.layout}
            items={block.fields}
            renderItem={(field) => (
              <ManagerFormField
                form={form}
                basePath={path}
                config={buildFieldConfig(field)}
              />
            )}
            renderComponent={(node, nodeFields) => (
              <ComponentNode
                form={form}
                basePath={path}
                node={node}
                fields={nodeFields}
              />
            )}
          />
        </div>
      ))}
      {blockAreas.map((blockArea, areaIndex) => (
        <div
          key={blockArea.name}
          className={clx(
            (unsectioned.length > 0 || sections.length > 0 || areaIndex > 0) &&
              "border-t pt-4"
          )}
        >
          <AreaBlocks
            area={blockArea}
            name={`${path}.${blockArea.name}`}
            showLabel
          />
        </div>
      ))}
    </BlockPlaceContext.Provider>
  )
}
